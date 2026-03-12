import { Tile } from './Tile.js';

/**
 * Grid class - Manages the 6x6 game grid
 */
export class Grid {
    static SIZE = 6;
    // Darker, more distinct colors: Red, Green, Blue, Orange, Purple, Cyan
    static COLORS = ['#C0392B', '#27AE60', '#2980B9', '#D35400', '#8E44AD', '#16A085'];

    constructor() {
        this.cells = this.createEmptyGrid();
        this.score = 0;
        this.listeners = [];
    }

    createEmptyGrid() {
        const grid = [];
        for (let row = 0; row < Grid.SIZE; row++) {
            grid[row] = [];
            for (let col = 0; col < Grid.SIZE; col++) {
                grid[row][col] = null;
            }
        }
        return grid;
    }

    initialize() {
        this.cells = this.createEmptyGrid();
        this.score = 0;
        this.fillOuterEdge();
        this.notifyListeners('initialized');
    }

    fillOuterEdge() {
        for (let row = 0; row < Grid.SIZE; row++) {
            for (let col = 0; col < Grid.SIZE; col++) {
                if (this.isEdgePosition(row, col)) {
                    const color = this.getRandomColor();
                    const tile = new Tile(color, row, col);
                    this.cells[row][col] = tile;
                }
            }
        }
    }

    isEdgePosition(row, col) {
        return row === 0 || row === Grid.SIZE - 1 || col === 0 || col === Grid.SIZE - 1;
    }

    isInnerPosition(row, col) {
        return row > 0 && row < Grid.SIZE - 1 && col > 0 && col < Grid.SIZE - 1;
    }

    getRandomColor() {
        const index = Math.floor(Math.random() * Grid.COLORS.length);
        return Grid.COLORS[index];
    }

    getTile(row, col) {
        if (this.isValidPosition(row, col)) {
            return this.cells[row][col];
        }
        return null;
    }

    setTile(row, col, tile) {
        if (this.isValidPosition(row, col)) {
            this.cells[row][col] = tile;
            if (tile) {
                tile.setPosition(row, col);
            }
        }
    }

    isValidPosition(row, col) {
        return row >= 0 && row < Grid.SIZE && col >= 0 && col < Grid.SIZE;
    }

    isEmpty(row, col) {
        return this.getTile(row, col) === null;
    }

    isFull() {
        for (let row = 0; row < Grid.SIZE; row++) {
            for (let col = 0; col < Grid.SIZE; col++) {
                if (this.isEmpty(row, col)) {
                    return false;
                }
            }
        }
        return true;
    }

    slide(direction) {
        const movedTiles = [];
        let anyMoved = false;

        // Determine iteration order based on direction
        const rows = direction === 'down' ? [5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5];
        const cols = direction === 'right' ? [5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5];

        for (const row of rows) {
            for (const col of cols) {
                const tile = this.getTile(row, col);
                if (tile) {
                    const result = this.slideTile(tile, direction);
                    if (result.moved) {
                        anyMoved = true;
                        movedTiles.push({
                            tile: result.tile,
                            from: { row, col },
                            to: { row: result.newRow, col: result.newCol }
                        });
                    }
                }
            }
        }

        if (anyMoved) {
            this.notifyListeners('slid', { direction, movedTiles });
        }

        return { anyMoved, movedTiles };
    }

    slideTile(tile, direction) {
        const deltas = {
            'up': { dr: -1, dc: 0 },
            'down': { dr: 1, dc: 0 },
            'left': { dr: 0, dc: -1 },
            'right': { dr: 0, dc: 1 }
        };

        const delta = deltas[direction];
        let newRow = tile.row;
        let newCol = tile.col;
        let moved = false;

        // Keep moving in the direction until we hit a wall or another tile
        while (true) {
            const nextRow = newRow + delta.dr;
            const nextCol = newCol + delta.dc;

            if (!this.isValidPosition(nextRow, nextCol)) {
                break;
            }

            if (!this.isEmpty(nextRow, nextCol)) {
                break;
            }

            newRow = nextRow;
            newCol = nextCol;
            moved = true;
        }

        if (moved) {
            // Clear old position
            this.cells[tile.row][tile.col] = null;
            // Set new position
            tile.setPosition(newRow, newCol);
            tile.setSliding(direction);
            this.cells[newRow][newCol] = tile;
        }

        return { moved, tile, newRow, newCol };
    }

    findConnectedTiles() {
        const visited = this.createEmptyGrid();
        const groups = [];

        for (let row = 0; row < Grid.SIZE; row++) {
            for (let col = 0; col < Grid.SIZE; col++) {
                const tile = this.getTile(row, col);
                if (tile && !visited[row][col]) {
                    const group = this.findConnectedGroup(row, col, tile.color, visited);
                    if (group.length >= 3) {
                        groups.push(group);
                    }
                }
            }
        }

        return groups;
    }

    findConnectedGroup(startRow, startCol, color, visited) {
        const group = [];
        const stack = [{ row: startRow, col: startCol }];

        while (stack.length > 0) {
            const { row, col } = stack.pop();

            if (!this.isValidPosition(row, col)) continue;
            if (visited[row][col]) continue;

            const tile = this.getTile(row, col);
            if (!tile || tile.color !== color) continue;

            visited[row][col] = true;
            group.push(tile);

            // Add neighbors (up, down, left, right)
            stack.push({ row: row - 1, col });
            stack.push({ row: row + 1, col });
            stack.push({ row, col: col - 1 });
            stack.push({ row, col: col + 1 });
        }

        return group;
    }

    clearTiles(tiles) {
        for (const tile of tiles) {
            this.cells[tile.row][tile.col] = null;
            tile.markForRemoval();
        }
        this.score += tiles.length;
        this.notifyListeners('tilesCleared', { tiles, score: this.score });
    }

    addRandomTileToEdge() {
        const emptyEdgePositions = [];

        for (let row = 0; row < Grid.SIZE; row++) {
            for (let col = 0; col < Grid.SIZE; col++) {
                if (this.isEdgePosition(row, col) && this.isEmpty(row, col)) {
                    emptyEdgePositions.push({ row, col });
                }
            }
        }

        if (emptyEdgePositions.length > 0) {
            const randomIndex = Math.floor(Math.random() * emptyEdgePositions.length);
            const { row, col } = emptyEdgePositions[randomIndex];
            const color = this.getRandomColor();
            const tile = new Tile(color, row, col);
            tile.setNew(true);
            this.setTile(row, col, tile);
            this.notifyListeners('tileAdded', { tile, row, col });
            return tile;
        }

        return null;
    }

    hasValidMoves() {
        // Check if any slide direction would result in movement
        const directions = ['up', 'down', 'left', 'right'];

        for (const direction of directions) {
            // Create a temporary copy to test
            const tempGrid = this.clone();
            const result = tempGrid.slide(direction);
            if (result.anyMoved) {
                return true;
            }
        }

        return false;
    }

    clone() {
        const clonedGrid = new Grid();
        clonedGrid.score = this.score;

        for (let row = 0; row < Grid.SIZE; row++) {
            for (let col = 0; col < Grid.SIZE; col++) {
                const tile = this.getTile(row, col);
                if (tile) {
                    clonedGrid.setTile(row, col, tile.clone());
                }
            }
        }

        return clonedGrid;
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

    getAllTiles() {
        const tiles = [];
        for (let row = 0; row < Grid.SIZE; row++) {
            for (let col = 0; col < Grid.SIZE; col++) {
                const tile = this.getTile(row, col);
                if (tile) {
                    tiles.push(tile);
                }
            }
        }
        return tiles;
    }
}
