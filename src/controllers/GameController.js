import { Grid } from '../models/Grid.js';

/**
 * GameController - Main game logic controller
 * Manages game state, handles game flow, and coordinates between models and views
 */
export class GameController {
    constructor(renderer, inputHandler) {
        this.grid = new Grid();
        this.renderer = renderer;
        this.inputHandler = inputHandler;
        this.isAnimating = false;
        this.isGameOver = false;
        this.listeners = [];
        
        // Load high score from local storage
        this.highScore = parseInt(localStorage.getItem('shift-high-score')) || 0;

        // Bind methods
        this.handleInput = this.handleInput.bind(this);

        // Set up input handler callback
        this.inputHandler.setInputCallback(this.handleInput);

        // Set up grid listener
        this.grid.addListener(this.handleGridEvent.bind(this));
    }

    start() {
        this.grid.initialize();
        this.renderer.updateHighScore(this.highScore);
        this.renderer.render(this.grid);
        this.inputHandler.enable();
        this.notifyListeners('gameStarted', { score: 0 });
    }

    restart() {
        this.isGameOver = false;
        this.isAnimating = false;
        this.grid.initialize();
        this.renderer.render(this.grid);
        this.inputHandler.enable();
        this.notifyListeners('gameRestarted', { score: 0 });
    }

    updateHighScore() {
        if (this.grid.score > this.highScore) {
            this.highScore = this.grid.score;
            localStorage.setItem('shift-high-score', this.highScore);
            this.renderer.updateHighScore(this.highScore);
        }
    }

    async handleInput(direction) {
        if (this.isAnimating || this.isGameOver) {
            return;
        }

        this.isAnimating = true;
        this.inputHandler.disable();

        // Perform slide
        const slideResult = this.grid.slide(direction);

        if (slideResult.anyMoved) {
            // Re-render grid at new positions first
            this.renderer.render(this.grid);

            // Then animate from old positions to new positions
            await this.renderer.animateSlide(slideResult.movedTiles, this.grid);

            // Process matches in a loop (cascading clears)
            await this.processMatches();

            // Add a new random tile to edge
            const newTile = this.grid.addRandomTileToEdge();
            if (newTile) {
                await this.renderer.animateNewTile(newTile);
                newTile.setNew(false);

                // Check if new tile creates a match
                await this.processMatches();
            }

            // Check for game over
            if (this.checkGameOver()) {
                await this.handleGameOver();
            }
        }

        this.isAnimating = false;
        this.inputHandler.enable();
    }

    async processMatches() {
        let groups = this.grid.findConnectedTiles();

        while (groups.length > 0) {
            // Highlight all groups first
            for (const group of groups) {
                await this.renderer.highlightGroup(group);
            }

            // Clear groups one by one
            for (const group of groups) {
                await this.renderer.animateClear(group);
                this.grid.clearTiles(group);
                this.updateHighScore();
                this.notifyListeners('scoreUpdated', { score: this.grid.score });
            }

            // Update the display after clearing
            this.renderer.render(this.grid);

            // Check for new matches created by clearing
            groups = this.grid.findConnectedTiles();
        }
    }

    checkGameOver() {
        // Game is over when grid is full and no valid moves
        if (this.grid.isFull() && !this.grid.hasValidMoves()) {
            return true;
        }
        return false;
    }

    async handleGameOver() {
        this.isGameOver = true;
        this.inputHandler.disable();

        await this.renderer.animateGameOver(this.grid.score);

        this.notifyListeners('gameOver', { score: this.grid.score });
    }

    handleGridEvent(event, data) {
        // Forward grid events to listeners
        this.notifyListeners(event, data);
    }

    addListener(callback) {
        this.listeners.push(callback);
    }

    removeListener(callback) {
        this.listeners = this.listeners.filter(listener => listener !== callback);
    }

    notifyListeners(event, data = {}) {
        for (const listener of this.listeners) {
            listener(event, data);
        }
    }

    getScore() {
        return this.grid.score;
    }

    isGameRunning() {
        return !this.isGameOver;
    }
}
