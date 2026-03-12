import { Grid } from '../models/Grid.js';

/**
 * Renderer - Handles all visual rendering and animations
 */
export class Renderer {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.gridElement = null;
        this.scoreElement = null;
        this.tileElements = new Map();
        this.animationDuration = {
            slide: 180,
            highlight: 400,
            clear: 350,
            newTile: 250,
            gameOver: 500
        };

        this.createGameBoard();
    }

    createGameBoard() {
        // Create startup page
        const startupPage = document.createElement('div');
        startupPage.className = 'startup-page';
        startupPage.innerHTML = `
            <h1>Shift</h1>
            <p class="subtitle">Color Matching Puzzle</p>
            <div class="instructions-panel">
                <h3>How to Play</h3>
                <ul>
                    <li>Use arrow keys or WASD to slide tiles</li>
                    <li>Connect 3 or more tiles of the same color</li>
                    <li>New tiles appear on the edge after each move</li>
                    <li>Don't let the grid fill up!</li>
                </ul>
            </div>
            <button id="start-game-btn" class="primary-button">Start Game</button>
        `;
        this.container.appendChild(startupPage);

        // Create game container (hidden initially)
        const gameContainer = document.createElement('div');
        gameContainer.className = 'game-container hidden';
        
        // Header with App Name and New Game button
        const header = document.createElement('div');
        header.className = 'game-header';
        header.innerHTML = `
            <div class="header-left">
                <h1>Shift</h1>
            </div>
            <div class="header-right">
                <button id="new-game-btn" class="secondary-button">New Game</button>
            </div>
        `;
        gameContainer.appendChild(header);

        // Score board
        const scoreBoard = document.createElement('div');
        scoreBoard.className = 'score-board';
        scoreBoard.innerHTML = `
            <div class="score-box">
                <span class="label">SCORE</span>
                <span class="value" id="current-score">0</span>
            </div>
            <div class="score-box">
                <span class="label">BEST</span>
                <span class="value" id="best-score">0</span>
            </div>
        `;
        gameContainer.appendChild(scoreBoard);

        // Create grid container
        this.gridElement = document.createElement('div');
        this.gridElement.className = 'grid-container';
        gameContainer.appendChild(this.gridElement);

        // Create instructions footer
        const instructions = document.createElement('div');
        instructions.className = 'instructions';
        instructions.innerHTML = 'Use arrow keys or WASD to slide tiles';
        gameContainer.appendChild(instructions);

        this.container.appendChild(gameContainer);

        // Event listeners for buttons
        document.getElementById('start-game-btn').addEventListener('click', () => {
            startupPage.classList.add('hidden');
            gameContainer.classList.remove('hidden');
        });

        document.getElementById('new-game-btn').addEventListener('click', () => {
            // Dispatch event for controller to catch
            const event = new CustomEvent('requestRestart');
            document.dispatchEvent(event);
        });
    }

    render(grid) {
        // Create a set of active tile IDs to check for removed tiles
        const activeTileIds = new Set();
        
        // Render all tiles
        for (let row = 0; row < Grid.SIZE; row++) {
            for (let col = 0; col < Grid.SIZE; col++) {
                const tile = grid.getTile(row, col);
                
                // Get the cell element
                const cellSelector = `.grid-cell[data-row="${row}"][data-col="${col}"]`;
                const cellElement = this.gridElement.querySelector(cellSelector) || 
                                    this.createCellElement(row, col);
                
                if (!this.gridElement.contains(cellElement)) {
                    this.gridElement.appendChild(cellElement);
                }
                
                if (tile) {
                    activeTileIds.add(tile.id);
                    
                    let tileElement = this.tileElements.get(tile.id);
                    
                    if (!tileElement) {
                        // Create new tile if it doesn't exist
                        tileElement = this.createTileElement(tile);
                        this.tileElements.set(tile.id, tileElement);
                        cellElement.appendChild(tileElement);
                    } else if (tileElement.parentElement !== cellElement) {
                        // Move tile to new position if needed
                        cellElement.appendChild(tileElement);
                    }
                } else {
                    // Ensure cell is empty if no tile
                    if (cellElement.hasChildNodes()) {
                        cellElement.innerHTML = '';
                    }
                }
            }
        }
        
        // Remove tile elements that are no longer in the grid
        for (const [id, element] of this.tileElements.entries()) {
            if (!activeTileIds.has(id)) {
                if (element.parentElement) {
                    element.parentElement.removeChild(element);
                }
                this.tileElements.delete(id);
            }
        }

        // Update score
        this.updateScore(grid.score);
    }

    createCellElement(row, col) {
        const cellElement = document.createElement('div');
        cellElement.className = 'grid-cell';
        cellElement.dataset.row = row;
        cellElement.dataset.col = col;
        return cellElement;
    }

    createTileElement(tile) {
        const tileElement = document.createElement('div');
        tileElement.className = 'tile';
        tileElement.dataset.tileId = tile.id;
        tileElement.style.backgroundColor = tile.color;

        // Add color class for styling
        tileElement.classList.add(this.getColorClass(tile.color));

        return tileElement;
    }

    getColorClass(color) {
        const colorClasses = {
            '#C0392B': 'tile-red',
            '#27AE60': 'tile-green',
            '#2980B9': 'tile-blue',
            '#D35400': 'tile-orange',
            '#8E44AD': 'tile-purple',
            '#16A085': 'tile-cyan'
        };
        return colorClasses[color] || '';
    }

    updateScore(score) {
        const scoreValue = document.getElementById('current-score');
        if (scoreValue) {
            scoreValue.textContent = score;
            // Add pulse animation
            scoreValue.classList.remove('score-pulse');
            void scoreValue.offsetWidth; // Trigger reflow
            scoreValue.classList.add('score-pulse');
        }
    }

    updateHighScore(highScore) {
        const highScoreValue = document.getElementById('best-score');
        if (highScoreValue) {
            highScoreValue.textContent = highScore;
        }
    }

    /**
     * Animate slide by first positioning tiles at old positions, then animating to new positions
     */
    async animateSlide(movedTiles, grid) {
        // First, position all tiles at their old positions visually
        for (const { tile, from, to } of movedTiles) {
            const tileElement = this.tileElements.get(tile.id);
            if (tileElement) {
                const cellSize = this.gridElement.offsetWidth / Grid.SIZE;
                // Calculate offset from current (new) position to old position
                const dx = (from.col - to.col) * cellSize;
                const dy = (from.row - to.row) * cellSize;
                // Position at old location
                tileElement.style.transform = `translate(${dx}px, ${dy}px)`;
                tileElement.style.transition = 'none';
            }
        }

        // Force reflow
        void this.gridElement.offsetWidth;

        // Now animate to new positions (transform = 0)
        for (const { tile } of movedTiles) {
            const tileElement = this.tileElements.get(tile.id);
            if (tileElement) {
                tileElement.style.transition = `transform ${this.animationDuration.slide}ms ease-out`;
                tileElement.style.transform = 'translate(0, 0)';
            }
        }

        await this.delay(this.animationDuration.slide);
    }

    async highlightGroup(tiles) {
        for (const tile of tiles) {
            const tileElement = this.tileElements.get(tile.id);
            if (tileElement) {
                tileElement.classList.add('tile-highlighted');
            }
        }
        await this.delay(this.animationDuration.highlight);
    }

    async animateClear(tiles) {
        const promises = tiles.map(tile => this.animateTileClear(tile));
        await Promise.all(promises);
        await this.delay(50);
    }

    animateTileClear(tile) {
        const tileElement = this.tileElements.get(tile.id);
        if (!tileElement) return Promise.resolve();

        tileElement.classList.remove('tile-highlighted');
        tileElement.classList.add('tile-clearing');

        return new Promise(resolve => {
            setTimeout(() => {
                const parent = tileElement.parentElement;
                if (parent) {
                    parent.innerHTML = '';
                }
                this.tileElements.delete(tile.id);
                resolve();
            }, this.animationDuration.clear);
        });
    }

    async animateNewTile(tile) {
        const cellSelector = `.grid-cell[data-row="${tile.row}"][data-col="${tile.col}"]`;
        const cellElement = this.gridElement.querySelector(cellSelector);

        if (!cellElement) return;

        // Check if tile already exists (from render call)
        let tileElement = this.tileElements.get(tile.id);
        
        if (!tileElement) {
            tileElement = this.createTileElement(tile);
            tileElement.classList.add('tile-new');
            cellElement.appendChild(tileElement);
            this.tileElements.set(tile.id, tileElement);
        } else {
            // If it exists, just add the animation class
            tileElement.classList.remove('tile-new');
            void tileElement.offsetWidth; // Trigger reflow
            tileElement.classList.add('tile-new');
        }

        await this.delay(this.animationDuration.newTile);

        tileElement.classList.remove('tile-new');
    }

    async animateGameOver(score) {
        // Create overlay
        const overlay = document.createElement('div');
        overlay.className = 'game-over-overlay';
        overlay.innerHTML = `
            <div class="game-over-content">
                <h2>Game Over!</h2>
                <p class="final-score">Final Score: <span>${score}</span></p>
                <button class="restart-button">Play Again</button>
            </div>
        `;

        this.container.appendChild(overlay);

        // Animate overlay appearance
        await this.delay(50);
        overlay.classList.add('visible');

        // Return a promise that resolves when restart is clicked
        return new Promise(resolve => {
            const restartButton = overlay.querySelector('.restart-button');
            restartButton.addEventListener('click', () => {
                overlay.classList.remove('visible');
                setTimeout(() => {
                    overlay.remove();
                    resolve();
                }, 300);
            });
        });
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    clearAll() {
        this.gridElement.innerHTML = '';
        this.tileElements.clear();
    }
}
