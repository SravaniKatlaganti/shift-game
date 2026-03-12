/**
 * InputHandler - Manages keyboard input for the game
 */
export class InputHandler {
    constructor() {
        this.enabled = false;
        this.callback = null;
        this.keyMap = {
            'ArrowUp': 'up',
            'ArrowDown': 'down',
            'ArrowLeft': 'left',
            'ArrowRight': 'right',
            'w': 'up',
            's': 'down',
            'a': 'left',
            'd': 'right',
            'W': 'up',
            'S': 'down',
            'A': 'left',
            'D': 'right'
        };

        this.handleKeyDown = this.handleKeyDown.bind(this);
    }

    setInputCallback(callback) {
        this.callback = callback;
    }

    enable() {
        if (!this.enabled) {
            this.enabled = true;
            document.addEventListener('keydown', this.handleKeyDown);
        }
    }

    disable() {
        if (this.enabled) {
            this.enabled = false;
            document.removeEventListener('keydown', this.handleKeyDown);
        }
    }

    handleKeyDown(event) {
        if (!this.enabled || !this.callback) {
            return;
        }

        const direction = this.keyMap[event.key];

        if (direction) {
            event.preventDefault();
            this.callback(direction);
        }
    }

    destroy() {
        this.disable();
        this.callback = null;
    }
}
