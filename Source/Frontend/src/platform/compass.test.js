import { headingFrom, turnBetween } from './compass';

const at = (alpha, beta = 0, gamma = 0) => headingFrom({ absolute: true, alpha, beta, gamma });

describe('compass heading', () => {
    it('follows the top edge of a phone lying flat', () => {
        expect(at(0)).toBeCloseTo(0);
        expect(at(90)).toBeCloseTo(270); // turned to the left: west
        expect(at(270)).toBeCloseTo(90);
    });

    it('stays the same while the phone is lifted upright', () => {
        [0, 30, 60, 89].forEach((beta) => expect(at(200, beta)).toBeCloseTo(160));
    });

    it('takes a rotated screen into account', () => {
        expect(headingFrom({ absolute: true, alpha: 0, beta: 0, gamma: 0 }, 90)).toBeCloseTo(90);
    });

    it('uses the heading iOS provides, and ignores readings without a fixed north', () => {
        expect(headingFrom({ webkitCompassHeading: 42, alpha: 7 })).toBe(42);
        expect(headingFrom({ absolute: false, alpha: 120 })).toBeNull();
        expect(headingFrom({ absolute: true, alpha: null })).toBeNull();
    });

    it('turns the short way round', () => {
        expect(turnBetween(350, 10)).toBe(20);
        expect(turnBetween(10, 350)).toBe(-20);
        expect(turnBetween(725, 0)).toBe(-5);
    });
});
