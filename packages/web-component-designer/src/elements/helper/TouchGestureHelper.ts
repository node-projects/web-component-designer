const panThreshold = 10;
const zoomThreshold = 10;

function touchPosition(touches: TouchList) {
    const first = touches[0];
    const second = touches[1];
    return {
        x: (first.clientX + second.clientX) / 2,
        y: (first.clientY + second.clientY) / 2,
        distance: Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY)
    };
}

export type TouchZoomDetail = {
    factor: number;
    diff: number;
    scale: number;
    center: { x: number; y: number };
    previousCenter: { x: number; y: number };
};

export class TouchGestureHelper {
    public static addTouchEvents(element: HTMLElement, signal?: AbortSignal) {
        return new TouchGestureHelper(element, signal);
    }

    private constructor(private readonly _target: HTMLElement, signal?: AbortSignal) {
        _target.addEventListener('touchstart', event => this._touchStart(event), { signal });
        _target.addEventListener('touchmove', event => this._touchMove(event), { passive: false, signal });
        _target.addEventListener('touchend', event => this._touchEnd(event), { signal });
        _target.addEventListener('touchcancel', event => this._touchEnd(event), { signal });
    }

    private _start?: ReturnType<typeof touchPosition>;
    private _previous?: ReturnType<typeof touchPosition>;
    private _mode?: 'pan' | 'zoom';

    public multitouchEventActive = false;

    _touchStart(event: TouchEvent) {
        this._mode = undefined;
        this.multitouchEventActive = event.touches.length === 2;
        this._start = this._previous = this.multitouchEventActive ? touchPosition(event.touches) : undefined;
    }

    _touchMove(event: TouchEvent) {
        if (event.touches.length !== 2) {
            this._touchEnd(event);
            return;
        }
        if (!this._start) return;

        event.preventDefault();
        const position = touchPosition(event.touches);
        const previous = this._previous;
        const factor = position.distance - this._start.distance;
        const x = this._start.x - position.x;
        const y = this._start.y - position.y;
        if (!this._mode) {
            if (Math.abs(factor) > zoomThreshold) this._mode = 'zoom';
            else if (Math.abs(x) > panThreshold || Math.abs(y) > panThreshold) this._mode = 'pan';
            else return;
        }

        this._previous = position;
        if (this._mode === 'zoom') {
            this._target.dispatchEvent(new CustomEvent<TouchZoomDetail>('zoom', { detail: {
                factor,
                diff: position.distance - previous.distance,
                scale: Math.max(1, position.distance) / Math.max(1, previous.distance),
                center: { x: position.x, y: position.y },
                previousCenter: { x: previous.x, y: previous.y }
            } }));
        } else {
            this._target.dispatchEvent(new CustomEvent('pan', { detail: {
                x, y, deltaX: previous.x - position.x, deltaY: previous.y - position.y
            } }));
        }
    }

    _touchEnd(_event: TouchEvent) {
        this.multitouchEventActive = false;
        this._start = this._previous = undefined;
        this._mode = undefined;
    }
}
