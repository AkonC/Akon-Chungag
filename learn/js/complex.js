// Immutable complex numbers. Arithmetic methods accept a number or a Complex.
export class Complex {
  constructor(re, im = 0) {
    this.re = re;
    this.im = im;
    Object.freeze(this);
  }

  static from(x) {
    return x instanceof Complex ? x : new Complex(x, 0);
  }

  static fromPolar(mag, deg) {
    const rad = (deg * Math.PI) / 180;
    return new Complex(mag * Math.cos(rad), mag * Math.sin(rad));
  }

  add(z) { z = Complex.from(z); return new Complex(this.re + z.re, this.im + z.im); }
  sub(z) { z = Complex.from(z); return new Complex(this.re - z.re, this.im - z.im); }
  mul(z) {
    z = Complex.from(z);
    return new Complex(this.re * z.re - this.im * z.im, this.re * z.im + this.im * z.re);
  }
  div(z) {
    z = Complex.from(z);
    const d = z.re * z.re + z.im * z.im;
    return new Complex((this.re * z.re + this.im * z.im) / d, (this.im * z.re - this.re * z.im) / d);
  }
  neg() { return new Complex(-this.re, -this.im); }
  abs() { return Math.hypot(this.re, this.im); }
  argDeg() { return (Math.atan2(this.im, this.re) * 180) / Math.PI; }
}
