/**
 * Tile class - Represents a single tile on the grid
 */
export class Tile {
    constructor(color = null, row = null, col = null) {
        this.id = Tile.generateId();
        this.color = color;
        this.row = row;
        this.col = col;
        this.isMarkedForRemoval = false;
        this.isNew = true;
        this.isSliding = false;
        this.slideDirection = null;
    }

    static idCounter = 0;

    static generateId() {
        return `tile-${++Tile.idCounter}`;
    }

    setColor(color) {
        this.color = color;
        return this;
    }

    setPosition(row, col) {
        this.row = row;
        this.col = col;
        return this;
    }

    markForRemoval() {
        this.isMarkedForRemoval = true;
        return this;
    }

    unmarkForRemoval() {
        this.isMarkedForRemoval = false;
        return this;
    }

    setSliding(direction) {
        this.isSliding = true;
        this.slideDirection = direction;
        return this;
    }

    clearSliding() {
        this.isSliding = false;
        this.slideDirection = null;
        return this;
    }

    setNew(isNew) {
        this.isNew = isNew;
        return this;
    }

    clone() {
        const clonedTile = new Tile(this.color, this.row, this.col);
        clonedTile.isMarkedForRemoval = this.isMarkedForRemoval;
        clonedTile.isNew = this.isNew;
        clonedTile.isSliding = this.isSliding;
        clonedTile.slideDirection = this.slideDirection;
        return clonedTile;
    }
}
