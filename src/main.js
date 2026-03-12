import { Renderer } from './views/Renderer.js';
import { InputHandler } from './controllers/InputHandler.js';
import { GameController } from './controllers/GameController.js';

/**
 * Main entry point for the Shift game
 * Wires together all components and starts the game
 */
class ShiftGame {
    constructor() {
        this.renderer = null;
        this.inputHandler = null;
        this.gameController = null;
    }

    init() {
        // Initialize components
        this.renderer = new Renderer('game');
        this.inputHandler = new InputHandler();
        this.gameController = new GameController(this.renderer, this.inputHandler);

        // Set up event listeners
        this.setupEventListeners();

        // Start the game
        this.gameController.start();

        console.log('Shift game initialized!');
    }

    setupEventListeners() {
        // Listen for game events
        this.gameController.addListener((event, data) => {
            switch (event) {
                case 'gameStarted':
                    console.log('Game started!');
                    break;
                case 'gameOver':
                    console.log(`Game over! Final score: ${data.score}`);
                    break;
                case 'scoreUpdated':
                    console.log(`Score updated: ${data.score}`);
                    break;
                case 'tilesCleared':
                    console.log(`Cleared ${data.tiles.length} tiles! New score: ${data.score}`);
                    break;
                case 'tileAdded':
                    console.log(`New tile added at (${data.row}, ${data.col})`);
                    break;
            }
        });

        // Handle restart button clicks (delegated from game over overlay)
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('restart-button')) {
                this.gameController.restart();
            }
        });

        // Handle new game request from UI
        document.addEventListener('requestRestart', () => {
            this.gameController.restart();
        });
    }
}

// Initialize the game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const game = new ShiftGame();
    game.init();
});
