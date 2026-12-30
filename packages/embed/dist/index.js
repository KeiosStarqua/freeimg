// \0rolldown/runtime.js
var o = Object.create, s = Object.defineProperty, c = Object.getOwnPropertyDescriptor, et = Object.getOwnPropertyNames, i = Object.getPrototypeOf, a = Object.prototype.hasOwnProperty, e = (e, t, n) => () => {
	if (n) throw n[0];
	try {
		return e && (t = e(e = 0)), t;
	} catch (e) {
		throw n = [e], e;
	}
}, t = (e, t) => () => (t || (e((t = { exports: {} }).exports, t, t.exports), e = null), t.exports), n = (e, t) => {
	let n = Object.setPrototypeOf({}, null);
	for (var r in e) s(n, r, {
		get: e[r],
		enumerable: !0
	});
	return t & 1 || s(n, Symbol.toStringTag, { value: "Module" }), t & 2 ? n : Object.preventExtensions(n);
}, l = (e, t, n, r) => {
	if (t && typeof t == "object" || typeof t == "function") for (let i of et(t)) !a.call(e, i) && i !== n && (r = c(t, i), s(e, i, {
		get: r && r.get && !r.configurable ? r.get : () => t[i],
		enumerable: !r || r.enumerable
	}));
	return e;
}, u = (e, t, n) => (n = e == null ? {} : o(i(e)), l(t || !e || !e.__esModule || !a.call(e, "default") ? s(n, "default", {
	value: e,
	enumerable: !0
}) : n, e)), d = /* @__PURE__ */ (() => {
	var e = /* @__PURE__ */ new WeakMap();
	return (t) => {
		var n = e.get(t);
		return n || (n = a.call(t, "module.exports") ? t["module.exports"] : l(s({}, "__esModule", { value: !0 }), t), e.set(t, n), n);
	};
})(), 
// ../media/src/errors.ts
f = class extends Error {
	constructor(e, t, n = void 0) {
		super(t || e), this.name = "MediaError", this.code = e, n !== void 0 && (this.detail = n);
	}
}, 
// ../../node_modules/.pnpm/@noble+hashes@2.5.1/node_modules/@noble/hashes/_u64.js
p = (e) => e / 2 ** 32 | 0, m = (e) => e >>> 0;
// ../../node_modules/.pnpm/@noble+hashes@2.5.1/node_modules/@noble/hashes/utils.js
function h(e) {
	return e instanceof Uint8Array || ArrayBuffer.isView(e) && e.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in e && e.BYTES_PER_ELEMENT === 1;
}
var g = (e) => e ? `"${e}" ` : "", _ = (e, t) => Object.prototype.hasOwnProperty.call(e, t);
function v(e, t = "") {
	if (typeof e != "number") throw TypeError(g(t) + "expected number, got " + typeof e);
	if (!Number.isSafeInteger(e) || e < 0) throw RangeError(g(t) + "expected integer >= 0, got " + e);
	return e;
}
function y(e, t = "outputLen") {
	if (v(e, t), e >= 2 ** 29) throw RangeError(g(t) + "expected fewer than 2^29 bytes");
	return e;
}
function b(e, t = "") {
	if (typeof e != "boolean") throw TypeError(g(t) + "expected boolean, got type=" + typeof e);
	return e;
}
function x(e, t, n = "") {
	if (h(e) && (t === void 0 || e.length === t)) return e;
	t !== void 0 && v(t, "length");
	let r = h(e), i = t === void 0 ? "" : ` of length ${t}`, a = r ? `length=${e.length}` : `type=${typeof e}`, o = g(n) + "expected Uint8Array" + i + ", got " + a;
	throw r ? RangeError(o) : TypeError(o);
}
function S(e) {
	if (typeof e != "function" || typeof e.create != "function") throw TypeError("expected hash wrapped by utils.createHasher");
	if (Object.prototype.hasOwnProperty.call(e, "tupleMode") && e.tupleMode) throw TypeError("expected a byte-stream hash");
	if (v(e.outputLen), v(e.blockLen), e.outputLen < 1 || e.blockLen < 1) throw Error("hash blockLen / outputLen must be >= 1");
}
var C = (e, t) => {
	if (typeof e != "object" || !e || Array.isArray(e) || Object.prototype.toString.call(e) !== "[object Object]") throw TypeError(g(t === "object" ? "" : t) + "expected object, got type=" + typeof e);
}, w = (e, t) => {
	if (C(e, t), ArrayBuffer.isView(e)) throw TypeError(`"${t}" expected object, got ArrayBuffer view`);
	if (_(e, "__proto__")) throw TypeError(`"${t}.__proto__" is not allowed`);
};
function T(e, t = !0) {
	if (t !== !0 && t !== !1) throw TypeError("\"checkFinished\" expected boolean, got type=" + typeof t);
	if (e.destroyed) throw Error("hash was destroyed");
	if (t && e.finished) throw Error("digest() was already called");
}
function ee(e, t) {
	x(e, void 0, "output");
	let n = t.outputLen;
	if (!(e.length >= n)) throw RangeError("\"output\" expected length >= " + n);
}
function te(e) {
	return new Uint32Array(e.buffer, e.byteOffset, Math.floor(e.byteLength / 4));
}
function E(...e) {
	for (let t = 0; t < e.length; t++) e[t].fill(0);
}
function ne(e) {
	return new DataView(e.buffer, e.byteOffset, e.byteLength);
}
var re = new Uint8Array(new Uint32Array([287454020]).buffer)[0] === 68;
function ie(e) {
	return e << 24 & 0xff000000 | e << 8 & 0xff0000 | e >>> 8 & 65280 | e >>> 24 & 255;
}
var ae = re ? (e) => e : (e) => ie(e) >>> 0, oe = re ? (e) => e : function(e) {
	for (let t = 0; t < e.length; t++) e[t] = ie(e[t]);
	return e;
}, se = typeof Uint8Array.from([]).toHex == "function" && typeof Uint8Array.fromHex == "function", ce = /* @__PURE__ */ Array.from({ length: 256 }, (e, t) => t.toString(16).padStart(2, "0"));
function le(e) {
	if (x(e), se) return e.toHex();
	let t = [], n = "";
	for (let r of e) t.push(ce[r]), t.length === 4096 && (n += t.join(""), t.length = 0);
	return n + t.join("");
}
function ue(e) {
	return e >= 48 && e <= 57 ? e - 48 : e >= 65 && e <= 70 ? e - 55 : e >= 97 && e <= 102 ? e - 87 : void 0;
}
function de(e) {
	if (typeof e != "string") throw TypeError("hex string expected, got " + typeof e);
	if (se) try {
		return Uint8Array.fromHex(e);
	} catch (e) {
		throw e instanceof SyntaxError ? RangeError(e.message) : e;
	}
	let t = e.length, n = t / 2;
	if (t % 2) throw RangeError("hex string expected, got unpadded hex of length " + t);
	let r = new Uint8Array(n);
	for (let t = 0, i = 0; t < n; t++, i += 2) {
		let n = ue(e.charCodeAt(i)), a = ue(e.charCodeAt(i + 1));
		if (n === void 0 || a === void 0) {
			let t = e[i] + e[i + 1];
			throw RangeError("hex string expected, got non-hex character \"" + t + "\" at index " + i);
		}
		r[t] = n * 16 + a;
	}
	return r;
}
function fe(...e) {
	let t = 0;
	for (let n = 0; n < e.length; n++) {
		let r = e[n];
		x(r), t += r.length;
	}
	let n = new Uint8Array(t);
	for (let t = 0, r = 0; t < e.length; t++) {
		let i = e[t];
		n.set(i, r), r += i.length;
	}
	return n;
}
function pe(e, t, n = "opts", r = []) {
	w(e, "defaults"), t !== void 0 && w(t, n);
	let i = Object.assign(Object.create(null), e, t);
	if (t === void 0) return i;
	let a = Object.getPrototypeOf(t);
	if ((a === Object.prototype || a === null) && Object.getOwnPropertyNames(t).length === Object.keys(t).length) return i;
	for (let n of r.concat(Object.keys(e))) if (_(t, n)) Object.prototype.propertyIsEnumerable.call(t, n) || (i[n] = t[n]);
	else if (n in t) {
		for (let e = a; e !== null; e = Object.getPrototypeOf(e)) if (_(e, n)) {
			if (e === Object.prototype) break;
			throw TypeError(`"${n}" option must be an own property`);
		}
	}
	return i;
}
function me(e, t) {
	try {
		return y(e.outputLen), e.update(t).digest();
	} catch (t) {
		throw e.destroy(), t;
	}
}
function he(e) {
	let t;
	try {
		return t = new Uint8Array(y(e.outputLen)), e.digestInto(t), t;
	} catch (n) {
		throw t && E(t), e.destroy(), n;
	}
}
function ge(e, t, n, r = !1) {
	let i = Uint8Array.prototype, a = Object.getPrototypeOf, o = ArrayBuffer.isView, s = Object.prototype.hasOwnProperty, c = Object.getOwnPropertyDescriptor(a(i), Symbol.toStringTag).get;
	return Object.freeze(Object.assign((l, u) => r && u !== void 0 || !o(l) || a(l) !== i || c.call(l) !== "Uint8Array" || s.call(l, "length") || s.call(l, "buffer") || s.call(l, "byteOffset") || s.call(l, "byteLength") || l.length > t ? e(l, u) : n(l, l.length), e));
}
function _e(e, t, n) {
	let r = t(void 0);
	return e.outputLen = r.outputLen, e.blockLen = r.blockLen, e.canXOF = r.canXOF, e.create = (e) => t(e), n && Object.assign(e, n), Object.freeze(e);
}
function r(e, t) {
	return _e((t, n) => {
		let r = e(n);
		try {
			return r.update(t).digest();
		} catch (e) {
			throw r.destroy(), e;
		}
	}, e, t);
}
function tt(e = 32) {
	v(e, "bytesLength");
	let t = typeof globalThis == "object" ? globalThis.crypto : null;
	if (typeof t?.getRandomValues != "function") throw Error("crypto.getRandomValues must be defined");
	if (e > 65536) throw RangeError(`"bytesLength" expected <= 65536, got ${e}`);
	return t.getRandomValues(new Uint8Array(e));
}
var nt = (e) => ({ oid: Uint8Array.from([
	6,
	9,
	96,
	134,
	72,
	1,
	101,
	3,
	4,
	2,
	e
]) }), 
// ../../node_modules/.pnpm/@noble+hashes@2.5.1/node_modules/@noble/hashes/_md.js
rt = class {
	blockLen;
	outputLen;
	canXOF = !1;
	padOffset;
	isLE;
	buffer;
	view;
	finished = !1;
	length = 0;
	pos = 0;
	destroyed = !1;
	constructor(e, t, n, r) {
		v(e, "blockLen"), v(t, "outputLen"), v(n, "padOffset"), b(r, "isLE"), this.blockLen = e, this.outputLen = t, this.padOffset = n, this.isLE = r, this.buffer = new Uint8Array(e), this.view = ne(this.buffer);
	}
	update(e) {
		T(this), x(e);
		let { view: t, buffer: n, blockLen: r } = this, i = e.length, a = !1;
		for (let o = 0; o < i;) {
			let s = Math.min(r - this.pos, i - o);
			if (s === r) {
				if (i - o < 2 * r && e.byteLength - o >= r) {
					n.set(i === r ? e : e.subarray(o, o + r)), this.process(t, 0), n.fill(0), o += r, a = !0;
					continue;
				}
				let s = ne(e);
				for (; r <= i - o; o += r) this.process(s, o);
				a = !0;
			} else n.set(o === 0 && s === i ? e : e.subarray(o, o + s), this.pos), this.pos += s, o += s, this.pos === r && (this.process(t, 0), this.pos = 0, a = !0);
		}
		return this.length += e.length, a && this.roundClean(), this;
	}
	digestInto(e) {
		T(this), ee(e, this), this.finished = !0;
		let { buffer: t, view: n, blockLen: r, isLE: i } = this, { pos: a } = this;
		t[a++] = 128, t.fill(0, a), this.padOffset > r - a && (this.process(n, 0), t.fill(0)), function(e, t, n, r) {
			let i = p(n), a = m(n);
			e.setUint32(t, r ? a : i, r), e.setUint32(t + 4, r ? i : a, r);
		}(n, r - 8, this.length * 8, i), this.process(n, 0), this.roundClean();
		let o = this.outputLen, s = o / 4, c = this.get();
		if (o % 4 || s > c.length) throw Error("invalid outputLen");
		for (let t = 0, n = 0; t < s; t++, n += 4) {
			let r = c[t];
			i ? (e[n] = r, e[n + 1] = r >>> 8, e[n + 2] = r >>> 16, e[n + 3] = r >>> 24) : (e[n] = r >>> 24, e[n + 1] = r >>> 16, e[n + 2] = r >>> 8, e[n + 3] = r);
		}
	}
	digest() {
		let { buffer: e, outputLen: t } = this;
		this.digestInto(e);
		let n = e.slice(0, t);
		return this.destroy(), n;
	}
	_cloneIntoMeta(e) {
		let { buffer: t, length: n, finished: r, destroyed: i, pos: a } = this;
		return e.destroyed = i, e.finished = r, e.length = n, e.pos = a, a && e.buffer.set(t), e;
	}
	clone() {
		return this._cloneInto();
	}
};
function it(e, t, n) {
	let r = 0;
	for (let n = 2, i = 0; i < e.length; n++) {
		let a = 2;
		for (; n % a;) a++;
		if (a === n) {
			let a = t(n) % 1 * 2 ** 32 | 0;
			e[i++] = a, r = (r << 5) - r + a | 0;
		}
	}
	if (r !== n) throw Error("invalid SHA2 constants");
	return e;
}
var at = /* @__PURE__ */ it(/* @__PURE__ */ new Uint32Array(8), Math.sqrt, -0x5a65adff), ot = /* @__PURE__ */ Uint32Array.from([
	0x6a09e667,
	0xf3bcc908,
	0xbb67ae85,
	0x84caa73b,
	0x3c6ef372,
	0xfe94f82b,
	0xa54ff53a,
	0x5f1d36f1,
	0x510e527f,
	0xade682d1,
	0x9b05688c,
	725511199,
	528734635,
	0xfb41bd6b,
	0x5be0cd19,
	327033209
]), 
// ../../node_modules/.pnpm/@noble+hashes@2.5.1/node_modules/@noble/hashes/blake2.js
st = oe, ct = class {
	S;
	buffer;
	buffer32;
	words;
	finished = !1;
	destroyed = !1;
	length = 0;
	pos = 0;
	blockLen;
	outputLen;
	canXOF = !1;
	constructor(e, t, n) {
		v(e), v(t), this.blockLen = e, this.outputLen = t, this.buffer = new Uint8Array(e), this.words = n || Uint32Array, this.buffer32 = new this.words(this.buffer.buffer, 0, e >>> 2);
	}
	update(e) {
		T(this), x(e);
		let { blockLen: t, buffer: n, buffer32: r } = this, i = e.length, a = e.byteOffset, o = e.buffer;
		for (let s = 0; s < i;) {
			this.pos === t && (st(r), this.compress(r, 0, !1), st(r), this.pos = 0);
			let c = Math.min(t - this.pos, i - s), l = a + s;
			if (re && c === t && !(l % 4) && s + c < i) {
				let e = new this.words(o, l, Math.floor((i - s) / 4));
				for (let n = 0; s + t < i; n += r.length, s += t) this.length += t, this.compress(e, n, !1);
			} else n.set(s === 0 && c === i ? e : e.subarray(s, s + c), this.pos), this.pos += c, this.length += c, s += c;
		}
		return this;
	}
	digestInto(e) {
		if (T(this), ee(e, this), e.byteOffset & 3) throw RangeError("\"output\" expected 4-byte aligned byteOffset, got " + e.byteOffset);
		let { pos: t, buffer32: n } = this;
		this.finished = !0, this.buffer.fill(0, t), st(n), this.compress(n, 0, !0), st(n);
		let r = this.get(), i = e === this.buffer ? n : te(e), a = Math.floor(this.outputLen / 4);
		for (let e = 0; e < a; e++) i[e] = ae(r[e]);
		let o = this.outputLen % 4;
		if (!o) return;
		let s = a * 4, c = r[a];
		for (let t = 0; t < o; t++) e[s + t] = c >>> 8 * t;
	}
	digest() {
		let { buffer: e, outputLen: t } = this;
		this.digestInto(e);
		let n = e.slice(0, t);
		return this.destroy(), n;
	}
	_cloneInto(e) {
		let { buffer: t, length: n, finished: r, destroyed: i, outputLen: a, pos: o } = this;
		return e ||= new this.constructor({ dkLen: a }), this.S && e.S.set(this.S), e.buffer.set(t), e.destroyed = i, e.finished = r, e.length = n, e.pos = o, e.outputLen = a, e;
	}
	clone() {
		return this._cloneInto();
	}
}, 
// ../../node_modules/.pnpm/@noble+hashes@2.5.1/node_modules/@noble/hashes/blake3.js
lt = {
	CHUNK_START: 1,
	CHUNK_END: 2,
	PARENT: 4,
	ROOT: 8,
	KEYED_HASH: 16,
	DERIVE_KEY_CONTEXT: 32,
	DERIVE_KEY_MATERIAL: 64
}, ut = /* @__PURE__ */ at.slice(), dt = /* @__PURE__ */ new Int32Array(ut), ft = [
	"dkLen",
	"key",
	"context"
], pt = oe;
function mt(e, t, n, r, i, a, o, s, c) {
	i |= 0, a |= 0, o |= 0, s |= 0;
	let l = n[0] | 0, u = n[1] | 0, d = n[2] | 0, f = n[3] | 0, p = n[4] | 0, m = n[5] | 0, h = n[6] | 0, g = n[7] | 0, _ = 0x6a09e667, v = -0x4498517b, y = 0x3c6ef372, b = -0x5ab00ac6, x = i, S = a, C = o, w = s, T = e[t] | 0, ee = e[t + 1] | 0, te = e[t + 2] | 0, E = e[t + 3] | 0, ne = e[t + 4] | 0, re = e[t + 5] | 0, ie = e[t + 6] | 0, ae = e[t + 7] | 0, oe = e[t + 8] | 0, se = e[t + 9] | 0, ce = e[t + 10] | 0, le = e[t + 11] | 0, ue = e[t + 12] | 0, de = e[t + 13] | 0, fe = e[t + 14] | 0, pe = e[t + 15] | 0;
	for (let e = 0, t = 0; e < 4; e++) l = (l + T | 0) + p | 0, u = (u + te | 0) + m | 0, d = (d + ne | 0) + h | 0, f = (f + ie | 0) + g | 0, x ^= l, x = x >>> 16 | x << 16, S ^= u, S = S >>> 16 | S << 16, C ^= d, C = C >>> 16 | C << 16, w ^= f, w = w >>> 16 | w << 16, _ = _ + x | 0, v = v + S | 0, y = y + C | 0, b = b + w | 0, p ^= _, p = p >>> 12 | p << 20, m ^= v, m = m >>> 12 | m << 20, h ^= y, h = h >>> 12 | h << 20, g ^= b, g = g >>> 12 | g << 20, l = (l + ee | 0) + p | 0, u = (u + E | 0) + m | 0, d = (d + re | 0) + h | 0, f = (f + ae | 0) + g | 0, x ^= l, x = x >>> 8 | x << 24, S ^= u, S = S >>> 8 | S << 24, C ^= d, C = C >>> 8 | C << 24, w ^= f, w = w >>> 8 | w << 24, _ = _ + x | 0, v = v + S | 0, y = y + C | 0, b = b + w | 0, p ^= _, p = p >>> 7 | p << 25, m ^= v, m = m >>> 7 | m << 25, h ^= y, h = h >>> 7 | h << 25, g ^= b, g = g >>> 7 | g << 25, l = (l + oe | 0) + m | 0, u = (u + ce | 0) + h | 0, d = (d + ue | 0) + g | 0, f = (f + fe | 0) + p | 0, w ^= l, w = w >>> 16 | w << 16, x ^= u, x = x >>> 16 | x << 16, S ^= d, S = S >>> 16 | S << 16, C ^= f, C = C >>> 16 | C << 16, y = y + w | 0, b = b + x | 0, _ = _ + S | 0, v = v + C | 0, m ^= y, m = m >>> 12 | m << 20, h ^= b, h = h >>> 12 | h << 20, g ^= _, g = g >>> 12 | g << 20, p ^= v, p = p >>> 12 | p << 20, l = (l + se | 0) + m | 0, u = (u + le | 0) + h | 0, d = (d + de | 0) + g | 0, f = (f + pe | 0) + p | 0, w ^= l, w = w >>> 8 | w << 24, x ^= u, x = x >>> 8 | x << 24, S ^= d, S = S >>> 8 | S << 24, C ^= f, C = C >>> 8 | C << 24, y = y + w | 0, b = b + x | 0, _ = _ + S | 0, v = v + C | 0, m ^= y, m = m >>> 7 | m << 25, h ^= b, h = h >>> 7 | h << 25, g ^= _, g = g >>> 7 | g << 25, p ^= v, p = p >>> 7 | p << 25, e < 3 && (l = (l + te | 0) + p | 0, u = (u + E | 0) + m | 0, d = (d + ae | 0) + h | 0, f = (f + ne | 0) + g | 0, x ^= l, x = x >>> 16 | x << 16, S ^= u, S = S >>> 16 | S << 16, C ^= d, C = C >>> 16 | C << 16, w ^= f, w = w >>> 16 | w << 16, _ = _ + x | 0, v = v + S | 0, y = y + C | 0, b = b + w | 0, p ^= _, p = p >>> 12 | p << 20, m ^= v, m = m >>> 12 | m << 20, h ^= y, h = h >>> 12 | h << 20, g ^= b, g = g >>> 12 | g << 20, l = (l + ie | 0) + p | 0, u = (u + ce | 0) + m | 0, d = (d + T | 0) + h | 0, f = (f + de | 0) + g | 0, x ^= l, x = x >>> 8 | x << 24, S ^= u, S = S >>> 8 | S << 24, C ^= d, C = C >>> 8 | C << 24, w ^= f, w = w >>> 8 | w << 24, _ = _ + x | 0, v = v + S | 0, y = y + C | 0, b = b + w | 0, p ^= _, p = p >>> 7 | p << 25, m ^= v, m = m >>> 7 | m << 25, h ^= y, h = h >>> 7 | h << 25, g ^= b, g = g >>> 7 | g << 25, l = (l + ee | 0) + m | 0, u = (u + ue | 0) + h | 0, d = (d + se | 0) + g | 0, f = (f + pe | 0) + p | 0, w ^= l, w = w >>> 16 | w << 16, x ^= u, x = x >>> 16 | x << 16, S ^= d, S = S >>> 16 | S << 16, C ^= f, C = C >>> 16 | C << 16, y = y + w | 0, b = b + x | 0, _ = _ + S | 0, v = v + C | 0, m ^= y, m = m >>> 12 | m << 20, h ^= b, h = h >>> 12 | h << 20, g ^= _, g = g >>> 12 | g << 20, p ^= v, p = p >>> 12 | p << 20, l = (l + le | 0) + m | 0, u = (u + re | 0) + h | 0, d = (d + fe | 0) + g | 0, f = (f + oe | 0) + p | 0, w ^= l, w = w >>> 8 | w << 24, x ^= u, x = x >>> 8 | x << 24, S ^= d, S = S >>> 8 | S << 24, C ^= f, C = C >>> 8 | C << 24, y = y + w | 0, b = b + x | 0, _ = _ + S | 0, v = v + C | 0, m ^= y, m = m >>> 7 | m << 25, h ^= b, h = h >>> 7 | h << 25, g ^= _, g = g >>> 7 | g << 25, p ^= v, p = p >>> 7 | p << 25, t = T, T = E, E = ue, ue = le, le = t, t = ee, ee = ne, ne = de, de = pe, pe = t, t = te, te = ce, ce = se, se = re, re = t, t = ie, ie = ae, ae = fe, fe = oe, oe = t);
	c && (r[8] = _ ^ n[0], r[9] = v ^ n[1], r[10] = y ^ n[2], r[11] = b ^ n[3], r[12] = x ^ n[4], r[13] = S ^ n[5], r[14] = C ^ n[6], r[15] = w ^ n[7]), r[0] = l ^ _, r[1] = u ^ v, r[2] = d ^ y, r[3] = f ^ b, r[4] = p ^ x, r[5] = m ^ S, r[6] = h ^ C, r[7] = g ^ w;
}
var ht = /* @__PURE__ */ new Int32Array(24), D = !1;
function O(e, t, n, r) {
	let i = 0, a = 8;
	for (; i + 4 <= n; i += 4, a++) {
		let n = t + i;
		r[a] = e[n] | e[n + 1] << 8 | e[n + 2] << 16 | e[n + 3] << 24;
	}
	if (i < n) {
		let o = 0;
		for (let r = 0; i < n; i++, r += 8) o |= e[t + i] << r;
		r[a++] = o;
	}
	for (; a < 24; a++) r[a] = 0;
}
function gt(e, t, n) {
	let r = lt.CHUNK_START, i = dt, a = 0;
	if (re && t > 64 && !(e.byteOffset & 3)) {
		let o = new Int32Array(e.buffer, e.byteOffset, t >>> 2);
		for (; t - a > 64; a += 64, r = 0, i = n) mt(o, a >>> 2, i, n, 0, 0, 64, r, !1);
	} else for (; t - a > 64; a += 64, r = 0, i = n) O(e, a, 64, n), mt(n, 8, i, n, 0, 0, 64, r, !1);
	let o = t - a;
	O(e, a, o, n), mt(n, 8, i, n, 0, 0, o, r | lt.CHUNK_END | lt.ROOT, !1);
	let s = /* @__PURE__ */ new Uint8Array(32);
	for (let e = 0; e < 8; e++) {
		let t = n[e], r = e * 4;
		s[r] = t, s[r + 1] = t >>> 8, s[r + 2] = t >>> 16, s[r + 3] = t >>> 24;
	}
	return s;
}
var k = class e extends ct {
	canXOF = !0;
	chunkPos = 0;
	chunksDone = 0;
	flags = 0;
	IV;
	state;
	stack = [];
	posOut = 0;
	bufferOut32 = /* @__PURE__ */ new Int32Array(16);
	bufferOut;
	chunkOut = 0;
	enableXOF = !0;
	constructor(t, n = 0) {
		var r;
		let i = t === void 0 ? void 0 : pe({}, t, "opts", ft);
		super(64, i === void 0 || i.dkLen === void 0 ? 32 : i.dkLen, Int32Array);
		let a = i?.key, o = i?.context, s = o !== void 0;
		if (a !== void 0) {
			if (s) throw Error("cannot use both \"key\" and \"context\"");
			x(a, 32, "key");
			let e = function(e) {
				return Uint8Array.from(x(e));
			}(a);
			this.IV = te(e), oe(this.IV), this.flags = n | lt.KEYED_HASH;
		} else if (s) {
			x(o, void 0, "context");
			let t = new e({ dkLen: 32 }, lt.DERIVE_KEY_CONTEXT).update(o).digest();
			this.IV = te(t), oe(this.IV), this.flags = n | lt.DERIVE_KEY_MATERIAL;
		} else this.IV = ut, this.flags = n;
		this.state = /* @__PURE__ */ new Int32Array(8), this.state.set(this.IV), this.bufferOut = (r = this.bufferOut32, new Uint8Array(r.buffer, r.byteOffset, r.byteLength));
	}
	get() {
		return [];
	}
	set() {}
	compress(e, t = 0, n = !1) {
		let r = this.flags;
		this.chunkPos || (r |= lt.CHUNK_START), (this.chunkPos === 15 || n) && (r |= lt.CHUNK_END), n || (this.pos = this.blockLen);
		let i = this.chunksDone;
		if (mt(e, t, this.state, this.state, m(i), p(i), this.pos, r, !1), this.chunkPos += 1, this.chunkPos === 16 || n) {
			let { IV: e, stack: t, buffer32: r } = this, i = this.state, a;
			for (let o = this.chunksDone + 1; n || !(o & 1); o = Math.floor(o / 2)) {
				let n = t.pop();
				if (!n) break;
				r.set(n, 0), r.set(i, 8), i.set(e), mt(r, 0, i, i, 0, 0, 64, this.flags | lt.PARENT, !1), a && E(a), a = n;
			}
			this.chunksDone++, this.chunkPos = 0, t.push(i);
			let o = a || /* @__PURE__ */ new Int32Array(8);
			o.set(e), this.state = o;
		}
		this.pos = 0;
	}
	_cloneInto(e) {
		let t = !!e && e.finished && !e.destroyed;
		e = super._cloneInto(e);
		let { IV: n, flags: r, state: i, chunkPos: a, posOut: o, chunkOut: s, stack: c, chunksDone: l } = this;
		return e.state.set(i), e.stack = c.map((e) => Int32Array.from(e)), n === ut ? (e.IV !== ut && E(e.IV), e.IV = ut) : e.IV === ut ? e.IV = n.slice() : e.IV.set(n), e.flags = r, e.chunkPos = a, e.chunksDone = l, e.posOut = o, e.chunkOut = s, e.enableXOF = this.enableXOF, this.finished ? e.bufferOut32.set(this.bufferOut32) : t && E(e.bufferOut32), e;
	}
	destroy() {
		this.destroyed = !0, E(this.state, this.buffer32, this.bufferOut32), this.IV !== ut && E(this.IV), E(...this.stack);
	}
	b2CompressOut() {
		let { state: e, pos: t, flags: n, buffer32: r, bufferOut32: i } = this, a = this.chunkOut++, o = m(a), s = p(a);
		pt(r), mt(r, 0, e, i, o, s, t, n, !0), pt(r), pt(i), this.posOut = 0;
	}
	finish() {
		if (this.finished) return;
		this.finished = !0, this.buffer.fill(0, this.pos);
		let e = this.flags | lt.ROOT;
		this.stack.length ? (e |= lt.PARENT, pt(this.buffer32), this.compress(this.buffer32, 0, !0), pt(this.buffer32), this.chunksDone = 0, this.pos = this.blockLen) : e |= (this.chunkPos ? 0 : lt.CHUNK_START) | lt.CHUNK_END, this.flags = e, this.posOut = this.blockLen;
	}
	writeInto(e) {
		T(this, !1), x(e), this.finish();
		let { blockLen: t, bufferOut: n } = this;
		for (let r = 0, i = e.length; r < i;) {
			this.posOut >= t && this.b2CompressOut();
			let a = Math.min(t - this.posOut, i - r);
			if (this.posOut === 0 && a === t) e.set(n, r);
			else for (let t = 0; t < a; t++) e[r + t] = n[this.posOut + t];
			this.posOut += a, r += a;
		}
		return e;
	}
	xofInto(e) {
		if (!this.enableXOF) throw Error("no XOF after digest()");
		return this.writeInto(e);
	}
	xof(e) {
		return this.xofInto(new Uint8Array(y(e, "bytes")));
	}
	digestInto(e) {
		if (ee(e, this), this.finished) throw Error("digest() was already called");
		this.enableXOF = !1, this.writeInto(e.length === this.outputLen ? e : e.subarray(0, this.outputLen)), this.destroy();
	}
	digest() {
		return T(this), he(this);
	}
}, A = /* @__PURE__ */ ge(/* @__PURE__ */ function(e, t) {
	return _e((t, n) => me(e(n), t), e, t);
}((e) => new k(e)), 1024, function(e, t) {
	let n = !D, r = n ? ht : /* @__PURE__ */ new Int32Array(24);
	n && (D = !0);
	try {
		return gt(e, t, r);
	} finally {
		for (let e = 0; e < 24; e++) r[e] = 0;
		n && (D = !1);
	}
}, !0);
// ../../node_modules/.pnpm/@noble+ciphers@2.5.0/node_modules/@noble/ciphers/utils.js
function j(e) {
	return e instanceof Uint8Array || ArrayBuffer.isView(e) && e.constructor.name === "Uint8Array" && "BYTES_PER_ELEMENT" in e && e.BYTES_PER_ELEMENT === 1;
}
var M = (e) => e ? `"${e}" ` : "";
function N(e, t = "") {
	if (typeof e != "number") throw TypeError(M(t) + "expected number, got " + typeof e);
	if (!Number.isSafeInteger(e) || e < 0) throw RangeError(M(t) + "expected integer >= 0, got " + e);
	return e;
}
function _t(e, t, n = "") {
	if (j(e) && (t === void 0 || e.length === t)) return e;
	t !== void 0 && N(t, "length");
	let r = j(e), i = t === void 0 ? "" : ` of length ${t}`, a = r ? `length=${e.length}` : `type=${typeof e}`, o = M(n) + "expected Uint8Array" + i + ", got " + a;
	throw r ? RangeError(o) : TypeError(o);
}
function en(...e) {
	for (let t = 0; t < e.length; t++) e[t].fill(0);
}
var tn = new Uint8Array(new Uint32Array([287454020]).buffer)[0] === 68;
function P(e) {
	return e << 24 & 0xff000000 | e << 8 & 0xff0000 | e >>> 8 & 65280 | e >>> 24 & 255;
}
function nn(e, t) {
	if (e = _t(e), t = _t(t), e.length !== t.length) return !1;
	let n = 0;
	for (let r = 0; r < e.length; r++) n |= e[r] ^ t[r];
	return n === 0;
}
function rn(e, t, n = 0) {
	for (let r = n; r < e.length; r++) if (j(e[r])) throw TypeError(t ? "AAD expected as a single argument" : "AAD not supported");
}
var an = (e, t) => {
	function n(n, ...r) {
		if (_t(n, void 0, "key"), e.nonceLength !== void 0) {
			let t = r[0];
			_t(t, e.varSizeNonce ? void 0 : e.nonceLength, "nonce"), r[0] = function(e) {
				_t(e);
				let t = new Uint8Array(e.length);
				return t.set(e), t;
			}(t);
		}
		let i = e.tagLength, a = e.nonceLength === void 0 ? 0 : 1;
		e.withAAD || rn(r, !1, a), e.withAAD && r[a] !== void 0 && _t(r[a], void 0, "AAD");
		let o = t(n, ...r), s = (e, t) => {
			if (t !== void 0) {
				if (e !== 2) throw TypeError("cipher output not supported");
				_t(t, void 0, "output");
			}
		}, c = !1;
		return {
			encrypt(e, t) {
				return c = function(e) {
					if (!e) return !0;
					let t = /* @__PURE__ */ Error("cannot encrypt() twice with same key + nonce");
					throw Object.defineProperty(t, "code", { value: "ERR_CIPHER_ENCRYPT_TWICE" }), t;
				}(c), _t(e, void 0, "data"), s(o.encrypt.length, t), o.encrypt(e, t);
			},
			decrypt(e, t) {
				if (_t(e, void 0, "data"), i && e.length < i) throw Error("\"ciphertext\" expected length >= tagLength=" + i);
				return s(o.decrypt.length, t), o.decrypt(e, t);
			}
		};
	}
	return Object.assign(n, e), n;
}, 
// ../../node_modules/.pnpm/@noble+ciphers@2.5.0/node_modules/@noble/ciphers/_polyval.js
on = 16, sn = 512, cn = /* @__PURE__ */ (() => {
	let e = /* @__PURE__ */ new Int32Array(256);
	for (let t = 0; t < 256; t++) {
		let n = 0;
		for (let e = 0; e < 8; e++) t & 1 << e && (n ^= 0xe1000000 >>> 7 - e);
		e[t] = n;
	}
	return e;
})(), F = /* @__PURE__ */ new Int32Array(1024), I = /* @__PURE__ */ new Int32Array(1024), L = /* @__PURE__ */ new Int32Array(1024), R = /* @__PURE__ */ new Int32Array(1024), z = /* @__PURE__ */ new Int32Array(4), ln = /* @__PURE__ */ new Uint8Array(on), un = (e, t) => e[t] << 24 | e[t + 1] << 16 | e[t + 2] << 8 | e[t + 3], dn = (e, t) => e[t + 3] << 24 | e[t + 2] << 16 | e[t + 1] << 8 | e[t], fn = (e, t, n) => {
	e[t] = n >>> 24, e[t + 1] = n >>> 16, e[t + 2] = n >>> 8, e[t + 3] = n;
};
function pn(e, t, n, r, i, a, o, s, c) {
	let l = 0, u = 0, d = 0, f = 0;
	for (let p = 3; p >= 0; p--) {
		let m = p === 3 ? c : p === 2 ? s : p === 1 ? o : a;
		if (i) {
			if (p < 3) {
				let e = f;
				f = d, d = u, u = l ^ e << 31 ^ e << 30 ^ e << 25, l = e ^ e >>> 1 ^ e >>> 2 ^ e >>> 7;
			}
			let i = m >>> 24, a = (m >>> 16 & 255) + 256, o = (m >>> 8 & 255) + 512, s = (m & 255) + 768;
			l ^= e[i] ^ e[a] ^ e[o] ^ e[s], u ^= t[i] ^ t[a] ^ t[o] ^ t[s], d ^= n[i] ^ n[a] ^ n[o] ^ n[s], f ^= r[i] ^ r[a] ^ r[o] ^ r[s];
		} else for (let i = 0; i < 4; i++) {
			let i = cn[f & 255];
			f = f >>> 8 | d << 24, d = d >>> 8 | u << 24, u = u >>> 8 | l << 24, l = l >>> 8 ^ i;
			let a = m >>> 4 & 15, o = (m & 15) + 16;
			l ^= e[a] ^ e[o], u ^= t[a] ^ t[o], d ^= n[a] ^ n[o], f ^= r[a] ^ r[o], m >>>= 8;
		}
	}
	z[0] = l, z[1] = u, z[2] = d, z[3] = f;
}
function mn(e, t, n) {
	let r = z[0], i = z[1], a = z[2], o = z[3];
	if (n) for (let n = 0; n < t; n += 16) {
		let t = o >>> 24 ^ e[n + 3], s = ((o >>> 16 ^ e[n + 2]) & 255) + 256, c = ((o >>> 8 ^ e[n + 1]) & 255) + 512, l = ((o ^ e[n]) & 255) + 768, u = F[t] ^ F[s] ^ F[c] ^ F[l], d = I[t] ^ I[s] ^ I[c] ^ I[l], f = L[t] ^ L[s] ^ L[c] ^ L[l], p = R[t] ^ R[s] ^ R[c] ^ R[l], m = p;
		p = f, f = d, d = u ^ m << 31 ^ m << 30 ^ m << 25, u = m ^ m >>> 1 ^ m >>> 2 ^ m >>> 7, t = a >>> 24 ^ e[n + 7], s = ((a >>> 16 ^ e[n + 6]) & 255) + 256, c = ((a >>> 8 ^ e[n + 5]) & 255) + 512, l = ((a ^ e[n + 4]) & 255) + 768, u ^= F[t] ^ F[s] ^ F[c] ^ F[l], d ^= I[t] ^ I[s] ^ I[c] ^ I[l], f ^= L[t] ^ L[s] ^ L[c] ^ L[l], m = p ^= R[t] ^ R[s] ^ R[c] ^ R[l], p = f, f = d, d = u ^ m << 31 ^ m << 30 ^ m << 25, u = m ^ m >>> 1 ^ m >>> 2 ^ m >>> 7, t = i >>> 24 ^ e[n + 11], s = ((i >>> 16 ^ e[n + 10]) & 255) + 256, c = ((i >>> 8 ^ e[n + 9]) & 255) + 512, l = ((i ^ e[n + 8]) & 255) + 768, u ^= F[t] ^ F[s] ^ F[c] ^ F[l], d ^= I[t] ^ I[s] ^ I[c] ^ I[l], f ^= L[t] ^ L[s] ^ L[c] ^ L[l], m = p ^= R[t] ^ R[s] ^ R[c] ^ R[l], p = f, f = d, d = u ^ m << 31 ^ m << 30 ^ m << 25, u = m ^ m >>> 1 ^ m >>> 2 ^ m >>> 7, t = r >>> 24 ^ e[n + 15], s = ((r >>> 16 ^ e[n + 14]) & 255) + 256, c = ((r >>> 8 ^ e[n + 13]) & 255) + 512, l = ((r ^ e[n + 12]) & 255) + 768, r = u ^ F[t] ^ F[s] ^ F[c] ^ F[l], i = d ^ I[t] ^ I[s] ^ I[c] ^ I[l], a = f ^ L[t] ^ L[s] ^ L[c] ^ L[l], o = p ^ R[t] ^ R[s] ^ R[c] ^ R[l];
	}
	else for (let n = 0; n < t; n += 16) {
		let t = o >>> 24 ^ e[n + 12], s = ((o >>> 16 ^ e[n + 13]) & 255) + 256, c = ((o >>> 8 ^ e[n + 14]) & 255) + 512, l = ((o ^ e[n + 15]) & 255) + 768, u = F[t] ^ F[s] ^ F[c] ^ F[l], d = I[t] ^ I[s] ^ I[c] ^ I[l], f = L[t] ^ L[s] ^ L[c] ^ L[l], p = R[t] ^ R[s] ^ R[c] ^ R[l], m = p;
		p = f, f = d, d = u ^ m << 31 ^ m << 30 ^ m << 25, u = m ^ m >>> 1 ^ m >>> 2 ^ m >>> 7, t = a >>> 24 ^ e[n + 8], s = ((a >>> 16 ^ e[n + 9]) & 255) + 256, c = ((a >>> 8 ^ e[n + 10]) & 255) + 512, l = ((a ^ e[n + 11]) & 255) + 768, u ^= F[t] ^ F[s] ^ F[c] ^ F[l], d ^= I[t] ^ I[s] ^ I[c] ^ I[l], f ^= L[t] ^ L[s] ^ L[c] ^ L[l], m = p ^= R[t] ^ R[s] ^ R[c] ^ R[l], p = f, f = d, d = u ^ m << 31 ^ m << 30 ^ m << 25, u = m ^ m >>> 1 ^ m >>> 2 ^ m >>> 7, t = i >>> 24 ^ e[n + 4], s = ((i >>> 16 ^ e[n + 5]) & 255) + 256, c = ((i >>> 8 ^ e[n + 6]) & 255) + 512, l = ((i ^ e[n + 7]) & 255) + 768, u ^= F[t] ^ F[s] ^ F[c] ^ F[l], d ^= I[t] ^ I[s] ^ I[c] ^ I[l], f ^= L[t] ^ L[s] ^ L[c] ^ L[l], m = p ^= R[t] ^ R[s] ^ R[c] ^ R[l], p = f, f = d, d = u ^ m << 31 ^ m << 30 ^ m << 25, u = m ^ m >>> 1 ^ m >>> 2 ^ m >>> 7, t = r >>> 24 ^ e[n], s = ((r >>> 16 ^ e[n + 1]) & 255) + 256, c = ((r >>> 8 ^ e[n + 2]) & 255) + 512, l = ((r ^ e[n + 3]) & 255) + 768, r = u ^ F[t] ^ F[s] ^ F[c] ^ F[l], i = d ^ I[t] ^ I[s] ^ I[c] ^ I[l], a = f ^ L[t] ^ L[s] ^ L[c] ^ L[l], o = p ^ R[t] ^ R[s] ^ R[c] ^ R[l];
	}
	z[0] = r, z[1] = i, z[2] = a, z[3] = o;
}
function hn(e, t, n) {
	let r = t.length, i = r - r % on;
	if (i > 0) {
		if (e === 1024) mn(t, i, n);
		else for (let e = 0; e < i; e += on) n ? pn(F, I, L, R, !1, z[0] ^ dn(t, e + 12), z[1] ^ dn(t, e + 8), z[2] ^ dn(t, e + 4), z[3] ^ dn(t, e)) : pn(F, I, L, R, !1, z[0] ^ un(t, e), z[1] ^ un(t, e + 4), z[2] ^ un(t, e + 8), z[3] ^ un(t, e + 12));
	}
	if (i < r) {
		ln.fill(0), ln.set(t.subarray(i));
		try {
			e === 1024 ? mn(ln, on, n) : n ? pn(F, I, L, R, !1, z[0] ^ dn(ln, 12), z[1] ^ dn(ln, 8), z[2] ^ dn(ln, 4), z[3] ^ dn(ln, 0)) : pn(F, I, L, R, !1, z[0] ^ un(ln, 0), z[1] ^ un(ln, 4), z[2] ^ un(ln, 8), z[3] ^ un(ln, 12));
		} finally {
			ln.fill(0);
		}
	}
}
function gn(e, t, n, r, i) {
	pn(F, I, L, R, e === 1024, z[0] ^ t, z[1] ^ n, z[2] ^ r, z[3] ^ i);
}
function _n(e, t, n, r, i, a, o) {
	fn(e, t, z[0] ^ n), fn(e, t + 4, z[1] ^ r), fn(e, t + 8, z[2] ^ i), fn(e, t + 12, z[3] ^ a), o && e.subarray(t, t + on).reverse();
}
function er(e) {
	z.fill(0), ln.fill(0), F.fill(0, 0, e), I.fill(0, 0, e), L.fill(0, 0, e), R.fill(0, 0, e);
}
// ../../node_modules/.pnpm/@noble+ciphers@2.5.0/node_modules/@noble/ciphers/aes.js
var tr = 16, nr = 283;
function rr(e) {
	return e << 1 ^ nr & -(e >> 7);
}
function ir(e, t) {
	let n = 0;
	for (; t > 0; t >>= 1) n ^= e & -(t & 1), e = rr(e);
	return n;
}
var B = /* @__PURE__ */ (() => {
	let e = /* @__PURE__ */ new Uint8Array(256);
	for (let t = 0, n = 1; t < 256; t++, n ^= rr(n)) e[t] = n;
	let t = /* @__PURE__ */ new Uint8Array(256);
	t[0] = 99;
	for (let n = 0; n < 255; n++) {
		let r = e[255 - n];
		r |= r << 8, t[e[n]] = (r ^ r >> 4 ^ r >> 5 ^ r >> 6 ^ r >> 7 ^ 99) & 255;
	}
	return en(e), t;
})(), ar = (e) => e << 24 | e >>> 8, or = (e) => e << 8 | e >>> 24, sr = (e) => {
	let t = /* @__PURE__ */ new Int32Array(256);
	for (let n = 0; n < 256; n++) {
		let r = B[n], i = ir(r, 3) << 24 | r << 16 | r << 8 | ir(r, 2);
		for (let t = 0; t < e; t++) i = or(i);
		t[n] = i;
	}
	return t;
}, V = /* @__PURE__ */ sr(0), H = /* @__PURE__ */ sr(1), U = /* @__PURE__ */ sr(2), W = /* @__PURE__ */ sr(3), cr = /* @__PURE__ */ (() => {
	let e = /* @__PURE__ */ new Uint8Array(16);
	for (let t = 0, n = 1; t < 16; t++, n = rr(n)) e[t] = n;
	return e;
})(), G = /* @__PURE__ */ new Int32Array(60), K = /* @__PURE__ */ new Int32Array(4), lr = /* @__PURE__ */ new Int32Array(1024), ur = /* @__PURE__ */ new Uint8Array(tr), dr = /* @__PURE__ */ new Uint8Array(tr), fr = (e, t) => e[t] | e[t + 1] << 8 | e[t + 2] << 16 | e[t + 3] << 24, pr = (e, t, n) => {
	e[t] = n, e[t + 1] = n >>> 8, e[t + 2] = n >>> 16, e[t + 3] = n >>> 24;
}, mr = (e) => B[e & 255] | B[e >>> 8 & 255] << 8 | B[e >>> 16 & 255] << 16 | B[e >>> 24] << 24;
function hr(e, t) {
	_t(e, void 0, "aes key"), function(e) {
		if (![
			16,
			24,
			32
		].includes(e.length)) throw Error("\"aes key\" expected Uint8Array of length 16/24/32, got length=" + e.length);
	}(e);
	let n = e.length, r = n >>> 2, i = n + 28;
	for (let n = 0, i = 0; n < r; n++, i += 4) t[n] = fr(e, i);
	for (let e = r; e < i; e++) {
		let n = t[e - 1];
		e % r === 0 ? n = mr(ar(n)) ^ cr[e / r - 1] : r > 6 && (e & 7) == 4 && (n = mr(n)), t[e] = t[e - r] ^ n;
	}
	return i;
}
function gr(e, t, n, r, i) {
	let a = i - 4;
	e ^= G[0], t ^= G[1], n ^= G[2], r ^= G[3];
	let o = 0, s = 0, c = 0, l = 0;
	for (let i = 4; i < a - 4; i += 8) o = V[e & 255] ^ H[t >>> 8 & 255] ^ U[n >>> 16 & 255] ^ W[r >>> 24] ^ G[i], s = V[t & 255] ^ H[n >>> 8 & 255] ^ U[r >>> 16 & 255] ^ W[e >>> 24] ^ G[i + 1], c = V[n & 255] ^ H[r >>> 8 & 255] ^ U[e >>> 16 & 255] ^ W[t >>> 24] ^ G[i + 2], l = V[r & 255] ^ H[e >>> 8 & 255] ^ U[t >>> 16 & 255] ^ W[n >>> 24] ^ G[i + 3], e = V[o & 255] ^ H[s >>> 8 & 255] ^ U[c >>> 16 & 255] ^ W[l >>> 24] ^ G[i + 4], t = V[s & 255] ^ H[c >>> 8 & 255] ^ U[l >>> 16 & 255] ^ W[o >>> 24] ^ G[i + 5], n = V[c & 255] ^ H[l >>> 8 & 255] ^ U[o >>> 16 & 255] ^ W[s >>> 24] ^ G[i + 6], r = V[l & 255] ^ H[o >>> 8 & 255] ^ U[s >>> 16 & 255] ^ W[c >>> 24] ^ G[i + 7];
	o = V[e & 255] ^ H[t >>> 8 & 255] ^ U[n >>> 16 & 255] ^ W[r >>> 24] ^ G[a - 4], s = V[t & 255] ^ H[n >>> 8 & 255] ^ U[r >>> 16 & 255] ^ W[e >>> 24] ^ G[a - 3], c = V[n & 255] ^ H[r >>> 8 & 255] ^ U[e >>> 16 & 255] ^ W[t >>> 24] ^ G[a - 2], l = V[r & 255] ^ H[e >>> 8 & 255] ^ U[t >>> 16 & 255] ^ W[n >>> 24] ^ G[a - 1], K[0] = (B[o & 255] | B[s >>> 8 & 255] << 8 | B[c >>> 16 & 255] << 16 | B[l >>> 24] << 24) ^ G[a], K[1] = (B[s & 255] | B[c >>> 8 & 255] << 8 | B[l >>> 16 & 255] << 16 | B[o >>> 24] << 24) ^ G[a + 1], K[2] = (B[c & 255] | B[l >>> 8 & 255] << 8 | B[o >>> 16 & 255] << 16 | B[s >>> 24] << 24) ^ G[a + 2], K[3] = (B[l & 255] | B[o >>> 8 & 255] << 8 | B[s >>> 16 & 255] << 16 | B[c >>> 24] << 24) ^ G[a + 3];
}
function _r(e, t, n, r, i, a, o, s, c, l, u, d, f) {
	let p = G[f], m = G[f + 1], h = G[f + 2], g = G[f + 3], _ = G[f + 4], v = G[f + 5], y = G[f + 6], b = G[f + 7], x = G[f + 8], S = G[f + 9], C = G[f + 10], w = G[f + 11], T = G[f + 12], ee = G[f + 13], te = G[f + 14], E = G[f + 15], ne = G[f + 16], re = G[f + 17], ie = G[f + 18], ae = G[f + 19], oe = G[f + 20], se = G[f + 21], ce = G[f + 22], le = G[f + 23], ue = G[f + 24], de = G[f + 25], fe = G[f + 26], pe = G[f + 27], me = G[f + 28], he = G[f + 29], ge = G[f + 30], _e = G[f + 31], et = G[12], tt = G[13], nt = G[14], rt = G[15], it = G[16], at = G[17], ot = G[18], st = G[19], ct = G[20], lt = G[21], ut = G[22], dt = G[23], ft = G[24], pt = G[25], mt = G[26], ht = G[27];
	for (; u < d; u += 4, a++) {
		let d = e ^ (s ? V[a ^ o] : W[a ^ o]), D = t ^ V[d & 255], O = n ^ W[d >>> 24], gt = r ^ U[d >>> 16 & 255], k = i ^ H[d >>> 8 & 255], A = 0, j = 0, M = 0, N = 0;
		f > 12 && (A = V[D & 255] ^ H[O >>> 8 & 255] ^ U[gt >>> 16 & 255] ^ W[k >>> 24] ^ et, j = V[O & 255] ^ H[gt >>> 8 & 255] ^ U[k >>> 16 & 255] ^ W[D >>> 24] ^ tt, M = V[gt & 255] ^ H[k >>> 8 & 255] ^ U[D >>> 16 & 255] ^ W[O >>> 24] ^ nt, N = V[k & 255] ^ H[D >>> 8 & 255] ^ U[O >>> 16 & 255] ^ W[gt >>> 24] ^ rt, D = V[A & 255] ^ H[j >>> 8 & 255] ^ U[M >>> 16 & 255] ^ W[N >>> 24] ^ it, O = V[j & 255] ^ H[M >>> 8 & 255] ^ U[N >>> 16 & 255] ^ W[A >>> 24] ^ at, gt = V[M & 255] ^ H[N >>> 8 & 255] ^ U[A >>> 16 & 255] ^ W[j >>> 24] ^ ot, k = V[N & 255] ^ H[A >>> 8 & 255] ^ U[j >>> 16 & 255] ^ W[M >>> 24] ^ st, f > 20 && (A = V[D & 255] ^ H[O >>> 8 & 255] ^ U[gt >>> 16 & 255] ^ W[k >>> 24] ^ ct, j = V[O & 255] ^ H[gt >>> 8 & 255] ^ U[k >>> 16 & 255] ^ W[D >>> 24] ^ lt, M = V[gt & 255] ^ H[k >>> 8 & 255] ^ U[D >>> 16 & 255] ^ W[O >>> 24] ^ ut, N = V[k & 255] ^ H[D >>> 8 & 255] ^ U[O >>> 16 & 255] ^ W[gt >>> 24] ^ dt, D = V[A & 255] ^ H[j >>> 8 & 255] ^ U[M >>> 16 & 255] ^ W[N >>> 24] ^ ft, O = V[j & 255] ^ H[M >>> 8 & 255] ^ U[N >>> 16 & 255] ^ W[A >>> 24] ^ pt, gt = V[M & 255] ^ H[N >>> 8 & 255] ^ U[A >>> 16 & 255] ^ W[j >>> 24] ^ mt, k = V[N & 255] ^ H[A >>> 8 & 255] ^ U[j >>> 16 & 255] ^ W[M >>> 24] ^ ht)), A = V[D & 255] ^ H[O >>> 8 & 255] ^ U[gt >>> 16 & 255] ^ W[k >>> 24] ^ p, j = V[O & 255] ^ H[gt >>> 8 & 255] ^ U[k >>> 16 & 255] ^ W[D >>> 24] ^ m, M = V[gt & 255] ^ H[k >>> 8 & 255] ^ U[D >>> 16 & 255] ^ W[O >>> 24] ^ h, N = V[k & 255] ^ H[D >>> 8 & 255] ^ U[O >>> 16 & 255] ^ W[gt >>> 24] ^ g, D = V[A & 255] ^ H[j >>> 8 & 255] ^ U[M >>> 16 & 255] ^ W[N >>> 24] ^ _, O = V[j & 255] ^ H[M >>> 8 & 255] ^ U[N >>> 16 & 255] ^ W[A >>> 24] ^ v, gt = V[M & 255] ^ H[N >>> 8 & 255] ^ U[A >>> 16 & 255] ^ W[j >>> 24] ^ y, k = V[N & 255] ^ H[A >>> 8 & 255] ^ U[j >>> 16 & 255] ^ W[M >>> 24] ^ b, A = V[D & 255] ^ H[O >>> 8 & 255] ^ U[gt >>> 16 & 255] ^ W[k >>> 24] ^ x, j = V[O & 255] ^ H[gt >>> 8 & 255] ^ U[k >>> 16 & 255] ^ W[D >>> 24] ^ S, M = V[gt & 255] ^ H[k >>> 8 & 255] ^ U[D >>> 16 & 255] ^ W[O >>> 24] ^ C, N = V[k & 255] ^ H[D >>> 8 & 255] ^ U[O >>> 16 & 255] ^ W[gt >>> 24] ^ w, D = V[A & 255] ^ H[j >>> 8 & 255] ^ U[M >>> 16 & 255] ^ W[N >>> 24] ^ T, O = V[j & 255] ^ H[M >>> 8 & 255] ^ U[N >>> 16 & 255] ^ W[A >>> 24] ^ ee, gt = V[M & 255] ^ H[N >>> 8 & 255] ^ U[A >>> 16 & 255] ^ W[j >>> 24] ^ te, k = V[N & 255] ^ H[A >>> 8 & 255] ^ U[j >>> 16 & 255] ^ W[M >>> 24] ^ E, A = V[D & 255] ^ H[O >>> 8 & 255] ^ U[gt >>> 16 & 255] ^ W[k >>> 24] ^ ne, j = V[O & 255] ^ H[gt >>> 8 & 255] ^ U[k >>> 16 & 255] ^ W[D >>> 24] ^ re, M = V[gt & 255] ^ H[k >>> 8 & 255] ^ U[D >>> 16 & 255] ^ W[O >>> 24] ^ ie, N = V[k & 255] ^ H[D >>> 8 & 255] ^ U[O >>> 16 & 255] ^ W[gt >>> 24] ^ ae, D = V[A & 255] ^ H[j >>> 8 & 255] ^ U[M >>> 16 & 255] ^ W[N >>> 24] ^ oe, O = V[j & 255] ^ H[M >>> 8 & 255] ^ U[N >>> 16 & 255] ^ W[A >>> 24] ^ se, gt = V[M & 255] ^ H[N >>> 8 & 255] ^ U[A >>> 16 & 255] ^ W[j >>> 24] ^ ce, k = V[N & 255] ^ H[A >>> 8 & 255] ^ U[j >>> 16 & 255] ^ W[M >>> 24] ^ le, A = V[D & 255] ^ H[O >>> 8 & 255] ^ U[gt >>> 16 & 255] ^ W[k >>> 24] ^ ue, j = V[O & 255] ^ H[gt >>> 8 & 255] ^ U[k >>> 16 & 255] ^ W[D >>> 24] ^ de, M = V[gt & 255] ^ H[k >>> 8 & 255] ^ U[D >>> 16 & 255] ^ W[O >>> 24] ^ fe, N = V[k & 255] ^ H[D >>> 8 & 255] ^ U[O >>> 16 & 255] ^ W[gt >>> 24] ^ pe, l[u] = c[u] ^ (B[A & 255] | B[j >>> 8 & 255] << 8 | B[M >>> 16 & 255] << 16 | B[N >>> 24] << 24) ^ me, l[u + 1] = c[u + 1] ^ (B[j & 255] | B[M >>> 8 & 255] << 8 | B[N >>> 16 & 255] << 16 | B[A >>> 24] << 24) ^ he, l[u + 2] = c[u + 2] ^ (B[M & 255] | B[N >>> 8 & 255] << 8 | B[A >>> 16 & 255] << 16 | B[j >>> 24] << 24) ^ ge, l[u + 3] = c[u + 3] ^ (B[N & 255] | B[A >>> 8 & 255] << 8 | B[j >>> 16 & 255] << 16 | B[M >>> 24] << 24) ^ _e;
	}
}
function ei(e, t, n, r, i, a, o, s, c, l) {
	let u = (t ? r : P(o)) >>> 0;
	if (l <= 8) {
		for (let d = 0; d < l; d += 4) if (t ? r = u : o = P(u), gr(r, i, a, o, e), c[d] = s[d] ^ K[0], c[d + 1] = s[d + 1] ^ K[1], c[d + 2] = s[d + 2] ^ K[2], c[d + 3] = s[d + 3] ^ K[3], u = u + 1 >>> 0, !n && !t && u === 0) {
			let e = P(a) + 1 >>> 0;
			if (a = P(e), e === 0) {
				let e = P(i) + 1 >>> 0;
				i = P(e), e === 0 && (r = P(P(r) + 1 >>> 0));
			}
		}
		t ? r = u : o = P(u), K[0] = r, K[1] = i, K[2] = a, K[3] = o;
		return;
	}
	let d = G[0], f = G[1], p = G[2], m = G[3], h = G[4], g = G[5], _ = G[6], v = G[7], y = G[8], b = G[9], x = G[10], S = G[11], C = e - 32, w = t ? d & 255 : m >>> 24, T, ee, te, E;
	if (t) {
		let e = i ^ f, t = a ^ p, n = o ^ m;
		T = H[e >>> 8 & 255] ^ U[t >>> 16 & 255] ^ W[n >>> 24] ^ h, ee = V[e & 255] ^ H[t >>> 8 & 255] ^ U[n >>> 16 & 255] ^ g, te = V[t & 255] ^ H[n >>> 8 & 255] ^ W[e >>> 24] ^ _, E = V[n & 255] ^ U[e >>> 16 & 255] ^ W[t >>> 24] ^ v;
	} else {
		let e = r ^ d, t = i ^ f, n = a ^ p;
		T = V[e & 255] ^ H[t >>> 8 & 255] ^ U[n >>> 16 & 255] ^ h, ee = V[t & 255] ^ H[n >>> 8 & 255] ^ W[e >>> 24] ^ g, te = V[n & 255] ^ U[e >>> 16 & 255] ^ W[t >>> 24] ^ _, E = H[e >>> 8 & 255] ^ U[t >>> 16 & 255] ^ W[n >>> 24] ^ v;
	}
	let ne = 0;
	for (; ne < l;) {
		let e = u & 255, o = 256 - e << 2, re = ne + o < l ? ne + o : l, ie, ae, oe;
		if (t) {
			let e = u ^ d;
			ie = ee ^ W[e >>> 24], ae = te ^ U[e >>> 16 & 255], oe = E ^ H[e >>> 8 & 255];
		} else {
			let e = P(u) ^ m;
			ie = ee ^ U[e >>> 16 & 255], ae = te ^ H[e >>> 8 & 255], oe = E ^ V[e & 255];
		}
		let se = H[ie >>> 8 & 255] ^ U[ae >>> 16 & 255] ^ W[oe >>> 24] ^ y, ce = V[ie & 255] ^ H[ae >>> 8 & 255] ^ U[oe >>> 16 & 255] ^ b, le = V[ae & 255] ^ H[oe >>> 8 & 255] ^ W[ie >>> 24] ^ x, ue = V[oe & 255] ^ U[ie >>> 16 & 255] ^ W[ae >>> 24] ^ S;
		_r(T, se, ce, le, ue, e, w, t, s, c, ne, re, C);
		let de = re - ne >>> 2, fe = u + de >>> 0;
		if (!n && !t && fe < u) {
			let e = P(a) + 1 >>> 0;
			if (a = P(e), e === 0) {
				let e = P(i) + 1 >>> 0;
				i = P(e), e === 0 && (r = P(P(r) + 1 >>> 0));
			}
			let t = r ^ d, n = i ^ f, o = a ^ p;
			T = V[t & 255] ^ H[n >>> 8 & 255] ^ U[o >>> 16 & 255] ^ h, ee = V[n & 255] ^ H[o >>> 8 & 255] ^ W[t >>> 24] ^ g, te = V[o & 255] ^ U[t >>> 16 & 255] ^ W[n >>> 24] ^ _, E = H[t >>> 8 & 255] ^ U[n >>> 16 & 255] ^ W[o >>> 24] ^ v;
		}
		u = fe, ne = re;
	}
	t ? r = u : o = P(u), K[0] = r, K[1] = i, K[2] = a, K[3] = o;
}
var ti = 0x40000000;
function ni(e, t, n, r, i, a, o, s, c) {
	let l = s.length, u = l - l % tr;
	if (u > 0) {
		if (tn && !((s.byteOffset | c.byteOffset) & 3)) {
			let l = 0;
			for (; l < u;) {
				let d = u - l > ti ? ti : u - l, f = d >>> 2, p = new Int32Array(s.buffer, s.byteOffset + l, f), m = new Int32Array(c.buffer, c.byteOffset + l, f);
				ei(e, t, n, r, i, a, o, p, m, f), r = K[0], i = K[1], a = K[2], o = K[3], l += d;
			}
		} else try {
			let l = 0;
			for (; l < u;) {
				let d = u - l > 4096 ? 4096 : u - l, f = d >>> 2;
				for (let e = 0, t = l; e < f; e++, t += 4) lr[e] = fr(s, t);
				ei(e, t, n, r, i, a, o, lr, lr, f), r = K[0], i = K[1], a = K[2], o = K[3];
				for (let e = 0, t = l; e < f; e++, t += 4) pr(c, t, lr[e]);
				l += d;
			}
		} finally {
			lr.fill(0);
		}
	}
	if (u < l) {
		gr(r, i, a, o, e);
		try {
			pr(ur, 0, K[0]), pr(ur, 4, K[1]), pr(ur, 8, K[2]), pr(ur, 12, K[3]);
			for (let e = u, t = 0; e < l; e++, t++) c[e] = s[e] ^ ur[t];
		} finally {
			ur.fill(0);
		}
	}
	K[0] = r, K[1] = i, K[2] = a, K[3] = o;
}
function ri(e, t, n, r) {
	let i = t * 8, a = n * 8, o = Math.floor(i / 4294967296) | 0, s = i | 0, c = Math.floor(a / 4294967296) | 0, l = a | 0;
	r ? gn(e, c, l, o, s) : gn(e, o, s, c, l);
}
var ii = /* @__PURE__ */ an({
	blockSize: 16,
	nonceLength: 12,
	tagLength: 16,
	withAAD: !0,
	varSizeNonce: !0
}, function(e, t, n, ...r) {
	if (rn(r, !0), t.length < 8) throw Error("aes/gcm: invalid nonce length");
	let i = t.length === 12;
	function a(e, r) {
		let a = n ? n.length : 0;
		gr(0, 0, 0, 0, e);
		let o = i ? r + a : r + a + t.length, s = function(e, t, n, r, i) {
			z[0] = 0, z[1] = 0, z[2] = 0, z[3] = 0;
			let a = i > sn;
			return function(e, t, n, r, i, a, o, s, c, l) {
				let u = 1 << a;
				for (let a = 0; a < i; a++) {
					let i = a * u;
					e[i] = 0, t[i] = 0, n[i] = 0, r[i] = 0;
					for (let a = u >>> 1; a >= 1; a >>>= 1) {
						let u = i + a;
						e[u] = o, t[u] = s, n[u] = c, r[u] = l;
						let d = -(l & 1);
						l = l >>> 1 | c << 31, c = c >>> 1 | s << 31, s = s >>> 1 | o << 31, o = o >>> 1 ^ 0xe1000000 & d;
					}
					for (let a = 2; a < u; a <<= 1) {
						let o = i + a, s = e[o], c = t[o], l = n[o], u = r[o];
						for (let d = 1; d < a; d++) {
							let a = i + d, f = o + d;
							e[f] = s ^ e[a], t[f] = c ^ t[a], n[f] = l ^ n[a], r[f] = u ^ r[a];
						}
					}
				}
			}(F, I, L, R, a ? 4 : 2, a ? 8 : 4, e, t, n, r), a ? 1024 : 32;
		}(P(K[0]), P(K[1]), P(K[2]), P(K[3]), o), c, l, u, d;
		if (i) c = fr(t, 0), l = fr(t, 4), u = fr(t, 8), d = 16777216;
		else {
			hn(s, t, !1);
			let e = t.length * 8;
			gn(s, 0, 0, Math.floor(e / 4294967296) | 0, e | 0);
			let n = z;
			c = P(n[0]), l = P(n[1]), u = P(n[2]), d = P(n[3]), z[0] = 0, z[1] = 0, z[2] = 0, z[3] = 0;
		}
		gr(c, l, u, d, e);
		let f = P(K[0]), p = P(K[1]), m = P(K[2]), h = P(K[3]), g = P(P(d) + 1 >>> 0);
		return {
			wipeLen: s,
			aadLen: a,
			j0: c,
			j1: l,
			j2: u,
			c3: g,
			tm0: f,
			tm1: p,
			tm2: m,
			tm3: h
		};
	}
	return {
		encrypt(t) {
			let r = t.length, i = 0;
			try {
				let o = hr(e, G), s = new Uint8Array(r + 16), c = a(o, r);
				i = c.wipeLen;
				let l = s.subarray(0, r);
				return ni(o, !1, !0, c.j0, c.j1, c.j2, c.c3, t, l), n && c.aadLen && hn(i, n, !1), r && hn(i, l, !1), ri(i, c.aadLen, r, !1), _n(s, r, c.tm0, c.tm1, c.tm2, c.tm3, !1), s;
			} finally {
				G.fill(0), K.fill(0), i && er(i);
			}
		},
		decrypt(t) {
			let r = t.subarray(0, -16), i = t.subarray(-16), o = r.length, s = 0;
			try {
				let t = hr(e, G), c = a(t, o);
				if (s = c.wipeLen, n && c.aadLen && hn(s, n, !1), o && hn(s, r, !1), ri(s, c.aadLen, o, !1), _n(dr, 0, c.tm0, c.tm1, c.tm2, c.tm3, !1), !nn(dr, i)) throw Error("aes-gcm: invalid tag");
				let l = new Uint8Array(o);
				return ni(t, !1, !0, c.j0, c.j1, c.j2, c.c3, r, l), l;
			} finally {
				G.fill(0), K.fill(0), dr.fill(0), s && er(s);
			}
		}
	};
}), 
// ../../node_modules/.pnpm/@noble+hashes@2.5.1/node_modules/@noble/hashes/hmac.js
ai = class {
	oHash;
	iHash;
	blockLen;
	outputLen;
	canXOF = !1;
	finished = !1;
	destroyed = !1;
	constructor(e, t) {
		if (S(e), x(t, void 0, "key"), this.iHash = e.create(), typeof this.iHash.update != "function") throw Error("expected Hash instance");
		this.blockLen = this.iHash.blockLen, this.outputLen = this.iHash.outputLen;
		let n = this.blockLen, r = new Uint8Array(n), i, a;
		try {
			if (t.length > n) {
				let n = e.create();
				try {
					i = new Uint8Array(y(n.outputLen)), n.update(t).digestInto(i);
				} finally {
					n.destroy();
				}
			}
			r.set(i ?? t);
			for (let e = 0; e < r.length; e++) r[e] ^= 54;
			this.iHash.update(r), this.oHash = a = e.create();
			for (let e = 0; e < r.length; e++) r[e] ^= 106;
			a.update(r);
		} catch (e) {
			throw this.iHash.destroy(), a?.destroy(), e;
		} finally {
			E(r), i && E(i);
		}
	}
	update(e) {
		return T(this), this.iHash.update(e), this;
	}
	digestInto(e) {
		T(this), ee(e, this), this.finished = !0;
		let t = e.subarray(0, this.outputLen);
		this.iHash.digestInto(t), this.oHash.update(t), this.oHash.digestInto(t), this.destroy();
	}
	digest() {
		return T(this), he(this);
	}
	_cloneInto(e) {
		let t = e;
		e ||= Object.create(Object.getPrototypeOf(this), {});
		let { oHash: n, iHash: r, finished: i, destroyed: a, blockLen: o, outputLen: s, canXOF: c } = this;
		return e = e, e.finished = i, e.destroyed = a, e.blockLen = o, e.outputLen = s, e.canXOF = c, e.oHash = n._cloneInto(t?.oHash), e.iHash = r._cloneInto(t?.iHash), e;
	}
	clone() {
		return this._cloneInto();
	}
	destroy() {
		this.destroyed = !0, this.oHash.destroy(), this.iHash.destroy();
	}
}, oi = /* @__PURE__ */ (() => {
	let e = ((e, t, n) => me(new ai(e, t), n));
	return e.create = (e, t) => new ai(e, t), e;
})(), 
// ../../node_modules/.pnpm/@noble+hashes@2.5.1/node_modules/@noble/hashes/hkdf.js
si = /* @__PURE__ */ Uint8Array.of(0), ci = /* @__PURE__ */ Uint8Array.of();
function li(e, t, n, r = 32, i) {
	S(e), v(r, "length"), x(t, void 0, "prk");
	let a = e.outputLen;
	if (t.length < a) throw Error("\"prk\" must be at least HashLen octets");
	if (r > 255 * a) throw Error("Length must be <= 255*HashLen");
	let o = Math.ceil(r / a);
	if (n === void 0 ? n = ci : x(n, void 0, "info"), !o) return i && E(t), /* @__PURE__ */ new Uint8Array();
	let s = i && o === 1 ? t : new Uint8Array(o * a), { iHash: c, oHash: l } = oi.create(e, t), u = i ? t : new Uint8Array(a), d = o > 1 ? i?.iHash || e.create() : void 0;
	for (let e = 0; e < o - 1; e++) {
		si[0] = e + 1;
		let t = c._cloneInto(d);
		e && t.update(u), t.update(n).update(si).digestInto(u), l._cloneInto(d).update(u).digestInto(u), s.set(u, a * e);
	}
	if (si[0] = o, o > 1 && c.update(u), c.update(n).update(si).digestInto(u), l.update(u).digestInto(u), s.set(u, a * (o - 1)), c.destroy(), l.destroy(), d?.destroy(), u !== s && E(u), E(si), r === s.length) return s;
	let f = s.slice(0, r);
	return E(s), f;
}
var ui = (e, t, n, r, i) => {
	S(e), v(i, "length"), n === void 0 && (n = new Uint8Array(e.outputLen));
	let a = oi.create(e, n).update(t);
	return li(e, a.digest(), r, i, a);
}, 
// ../../node_modules/.pnpm/@noble+hashes@2.5.1/node_modules/@noble/hashes/sha2.js
di = /* @__PURE__ */ it(/* @__PURE__ */ new Int32Array(64), Math.cbrt, -366505483), fi = /* @__PURE__ */ new Int32Array(/* @__PURE__ */ new ArrayBuffer(64)), pi = !1;
function mi(e, t, n) {
	e[t] = n >>> 24, e[t + 1] = n >>> 16, e[t + 2] = n >>> 8, e[t + 3] = n;
}
var hi = /* @__PURE__ */ new Int32Array(8);
function gi(e, t) {
	let n = e[0], r = e[1], i = e[2], a = e[3], o = e[4], s = e[5], c = e[6], l = e[7], u = 0, d = 0;
	for (let e = 0; e < 64; e += 2) {
		let f = e & 15, p = t[f];
		if (e >= 16) {
			let e = t[f + 1 & 15], n = t[f + 14 & 15];
			p = (p + ((e >>> 7 | e << 25) ^ (e >>> 18 | e << 14) ^ e >>> 3) | 0) + (t[f + 9 & 15] + ((n >>> 17 | n << 15) ^ (n >>> 19 | n << 13) ^ n >>> 10) | 0) | 0, t[f] = p;
		}
		u = ((l + di[e] | 0) + p | 0) + (c ^ o & (s ^ c)) | 0, u = u + ((o >>> 6 | o << 26) ^ (o >>> 11 | o << 21) ^ (o >>> 25 | o << 7)) | 0, d = ((n >>> 2 | n << 30) ^ (n >>> 13 | n << 19) ^ (n >>> 22 | n << 10)) + (n & r ^ i & (n ^ r)) | 0, l = c, c = s, s = o, o = a + u | 0, a = i, i = r, r = n, n = u + d | 0;
		let m = e + 1 & 15, h = t[m];
		if (e >= 16) {
			let e = t[m + 1 & 15], n = t[m + 14 & 15];
			h = (h + ((e >>> 7 | e << 25) ^ (e >>> 18 | e << 14) ^ e >>> 3) | 0) + (t[m + 9 & 15] + ((n >>> 17 | n << 15) ^ (n >>> 19 | n << 13) ^ n >>> 10) | 0) | 0, t[m] = h;
		}
		u = ((l + di[e + 1] | 0) + h | 0) + (c ^ o & (s ^ c)) | 0, u = u + ((o >>> 6 | o << 26) ^ (o >>> 11 | o << 21) ^ (o >>> 25 | o << 7)) | 0, d = ((n >>> 2 | n << 30) ^ (n >>> 13 | n << 19) ^ (n >>> 22 | n << 10)) + (n & r ^ i & (n ^ r)) | 0, l = c, c = s, s = o, o = a + u | 0, a = i, i = r, r = n, n = u + d | 0;
	}
	e[0] = n + e[0] | 0, e[1] = r + e[1] | 0, e[2] = i + e[2] | 0, e[3] = a + e[3] | 0, e[4] = o + e[4] | 0, e[5] = s + e[5] | 0, e[6] = c + e[6] | 0, e[7] = l + e[7] | 0;
}
function _i(e, t, n, r, i, a) {
	a.set(n);
	for (let n = 0;; n += 64) {
		let r = Math.min(64, Math.max(0, t - n)), o = 0;
		for (; o + 4 <= r; o += 4) {
			let t = n + o;
			i[o >>> 2] = e[t] << 24 | e[t + 1] << 16 | e[t + 2] << 8 | e[t + 3];
		}
		for (let e = o >>> 2; e < 16; e++) i[e] = 0;
		let s = 0, c = 24;
		for (; o < r; o++, c -= 8) s |= e[n + o] << c;
		t >= n && r < 64 && (i[o >>> 2] = s | 128 << c);
		let l = t - n < 56;
		if (l && (i[15] = t * 8), gi(a, i), l) break;
	}
	let o = new Uint8Array(r);
	for (let e = 0; e < r; e += 4) mi(o, e, a[e >>> 2]);
	return o;
}
var ea = class extends rt {
	S;
	constructor(e, t) {
		super(64, e, 8, !1);
		let n = /* @__PURE__ */ new Int32Array(8);
		n.set(t), this.S = n;
	}
	get() {
		return this.S;
	}
	_cloneInto(e) {
		return (e ||= new this.constructor()).S.set(this.S), this._cloneIntoMeta(e);
	}
	process(e, t) {
		for (let n = 0; n < 16; n++, t += 4) fi[n] = e.getInt32(t, !1);
		gi(this.S, fi);
	}
	roundClean() {
		for (let e = 0; e < 16; e++) fi[e] = 0;
	}
	destroy() {
		this.destroyed = !0, this.buffer.fill(0);
		for (let e = 0; e < 8; e++) this.S[e] = 0;
	}
}, ta = class extends ea {
	constructor() {
		super(32, at);
	}
}, na = /* @__PURE__ */ (() => {
	let e = /* @__PURE__ */ new Uint32Array(160), t = BigInt, n = t(2), r = t(3), i = t(2 ** 32);
	for (let a = 2, o = 0; o < 160; a++) {
		let s = 2;
		for (; a % s;) s++;
		if (s < a) continue;
		let c = t(a) << t(192), l = t(Math.ceil(Math.cbrt(a) * 2 ** 40)) << t(24), u;
		do
			u = l, l = (n * u + c / (u * u)) / r;
		while (l < u);
		e[o++] = Number(u / i), e[o++] = Number(u % i);
	}
	return e;
})(), ra = /* @__PURE__ */ new Uint32Array(16), ia = /* @__PURE__ */ new Uint32Array(16), aa = /* @__PURE__ */ new Int32Array(16), oa = !1;
function sa(e, t, n) {
	let r = e[0] | 0, i = e[1] | 0, a = e[2] | 0, o = e[3] | 0, s = e[4] | 0, c = e[5] | 0, l = e[6] | 0, u = e[7] | 0, d = e[8] | 0, f = e[9] | 0, p = e[10] | 0, m = e[11] | 0, h = e[12] | 0, g = e[13] | 0, _ = e[14] | 0, v = e[15] | 0;
	for (let e = 0; e < 80; e++) {
		let y = e & 15;
		if (e >= 16) {
			let e = t[y + 1 & 15], r = n[y + 1 & 15], i = t[y + 14 & 15], a = n[y + 14 & 15], o = e >>> 1 ^ r << 31 ^ e >>> 8 ^ r << 24 ^ e >>> 7, s = e << 31 ^ r >>> 1 ^ e << 24 ^ r >>> 8 ^ e << 25 ^ r >>> 7, c = i >>> 19 ^ a << 13 ^ i << 3 ^ a >>> 29 ^ i >>> 6, l = i << 13 ^ a >>> 19 ^ i >>> 29 ^ a << 3 ^ i << 26 ^ a >>> 6, u = n[y + 9 & 15] + n[y] + (s >>> 0) + (l >>> 0);
			t[y] = t[y + 9 & 15] + t[y] + o + c + (u / 2 ** 32 | 0), n[y] = u;
		}
		let b = d >>> 14 ^ f << 18 ^ d >>> 18 ^ f << 14 ^ d << 23 ^ f >>> 9, x = d << 18 ^ f >>> 14 ^ d << 14 ^ f >>> 18 ^ d >>> 9 ^ f << 23, S = (v >>> 0) + na[2 * e + 1] + n[y] + ((g ^ f & (m ^ g)) >>> 0) + (x >>> 0), C = _ + na[2 * e] + t[y] + (h ^ d & (p ^ h)) + b, w = r >>> 28 ^ i << 4 ^ r << 30 ^ i >>> 2 ^ r << 25 ^ i >>> 7, T = r << 4 ^ i >>> 28 ^ r >>> 2 ^ i << 30 ^ r >>> 7 ^ i << 25, ee = r & a ^ s & (r ^ a), te = i & o ^ c & (i ^ o);
		_ = h, v = g, h = p, g = m, p = d, m = f;
		let E = (u >>> 0) + S;
		d = l + C + (E / 2 ** 32 | 0) | 0, f = E | 0, l = s, u = c, s = a, c = o, a = r, o = i;
		let ne = S + (T >>> 0) + (te >>> 0);
		r = C + w + ee + (ne / 2 ** 32 | 0) | 0, i = ne | 0;
	}
	let y = (e[1] >>> 0) + (i >>> 0);
	e[0] += r + (y / 2 ** 32 | 0), e[1] = y, y = (e[3] >>> 0) + (o >>> 0), e[2] += a + (y / 2 ** 32 | 0), e[3] = y, y = (e[5] >>> 0) + (c >>> 0), e[4] += s + (y / 2 ** 32 | 0), e[5] = y, y = (e[7] >>> 0) + (u >>> 0), e[6] += l + (y / 2 ** 32 | 0), e[7] = y, y = (e[9] >>> 0) + (f >>> 0), e[8] += d + (y / 2 ** 32 | 0), e[9] = y, y = (e[11] >>> 0) + (m >>> 0), e[10] += p + (y / 2 ** 32 | 0), e[11] = y, y = (e[13] >>> 0) + (g >>> 0), e[12] += h + (y / 2 ** 32 | 0), e[13] = y, y = (e[15] >>> 0) + (v >>> 0), e[14] += _ + (y / 2 ** 32 | 0), e[15] = y;
}
function ca(e, t, n) {
	if (n + 4 <= t) return e[n] << 24 | e[n + 1] << 16 | e[n + 2] << 8 | e[n + 3];
	let r = 0;
	for (let i = 0; i < 4 && n + i <= t; i++) r |= (n + i < t ? e[n + i] : 128) << 24 - 8 * i;
	return r;
}
function la(e, t, n, r, i, a, o) {
	i.set(n);
	let s = t < 112 ? 128 : 256;
	for (let n = 0; n < s; n += 128) {
		for (let r = 0; r < 16; r++) a[r] = ca(e, t, n + r * 8), o[r] = ca(e, t, n + r * 8 + 4);
		n + 128 === s && (o[15] = t * 8), sa(i, a, o);
	}
	let c = new Uint8Array(r);
	for (let e = 0; e < r; e += 4) mi(c, e, i[e >>> 2]);
	return c;
}
var ua = class extends rt {
	S;
	constructor(e, t) {
		super(128, e, 16, !1), this.S = new Int32Array(t);
	}
	get() {
		return this.S;
	}
	_cloneInto(e) {
		return (e ||= new this.constructor()).S.set(this.S), this._cloneIntoMeta(e);
	}
	process(e, t) {
		for (let n = 0; n < 16; n++, t += 8) ra[n] = e.getUint32(t), ia[n] = e.getUint32(t + 4);
		sa(this.S, ra, ia);
	}
	roundClean() {
		E(ra, ia);
	}
	destroy() {
		this.destroyed = !0, E(this.buffer, this.S);
	}
}, da = class extends ua {
	constructor() {
		super(64, ot);
	}
}, fa = /* @__PURE__ */ function(e, t) {
	let n = e.outputLen;
	return ge(e, 119, (e, r) => function(e, t, n, r) {
		let i = !pi, a = i ? fi : /* @__PURE__ */ new Int32Array(16), o = i ? hi : /* @__PURE__ */ new Int32Array(8);
		i && (pi = !0);
		try {
			return _i(e, t, n, r, a, o);
		} finally {
			for (let e = 0; e < 16; e++) a[e] = 0;
			for (let e = 0; e < 8; e++) o[e] = 0;
			i && (pi = !1);
		}
	}(e, r, t, n));
}(/* @__PURE__ */ r(() => new ta(), /* @__PURE__ */ nt(1)), at), pa = /* @__PURE__ */ function(e, t) {
	let n = e.outputLen;
	return ge(e, 239, (e, r) => function(e, t, n, r) {
		let i = !oa, a = i ? aa : /* @__PURE__ */ new Int32Array(16), o = i ? ra : /* @__PURE__ */ new Uint32Array(16), s = i ? ia : /* @__PURE__ */ new Uint32Array(16);
		i && (oa = !0);
		try {
			return la(e, t, n, r, a, o, s);
		} finally {
			E(a, o, s), i && (oa = !1);
		}
	}(e, r, t, n));
}(/* @__PURE__ */ r(() => new da(), /* @__PURE__ */ nt(3)), ot), 
// ../media/src/cbor.ts
ma = 16, ha = 2e5, ga = 2 ** 53 - 1, _a = new TextEncoder(), eo = new TextDecoder("utf-8", { fatal: !0 }), to = (e) => {
	throw new f("INVALID", "Invalid CBOR: " + e);
};
function no(e, t) {
	(!Number.isSafeInteger(t) || t < 0 || t > ga) && to("uint out of range");
	let n = e << 5;
	if (t < 24) return Uint8Array.of(n | t);
	if (t <= 255) return Uint8Array.of(n | 24, t);
	if (t <= 65535) return Uint8Array.of(n | 25, t >>> 8, t & 255);
	if (t <= 0xffffffff) return Uint8Array.of(n | 26, t >>> 24 & 255, t >>> 16 & 255, t >>> 8 & 255, t & 255);
	let r = Math.floor(t / 4294967296), i = t >>> 0;
	return Uint8Array.of(n | 27, r >>> 24 & 255, r >>> 16 & 255, r >>> 8 & 255, r & 255, i >>> 24 & 255, i >>> 16 & 255, i >>> 8 & 255, i & 255);
}
var ro = (e) => {
	let t = 0;
	for (let n of e) t += n.length;
	let n = new Uint8Array(t), r = 0;
	for (let t of e) n.set(t, r), r += t.length;
	return n;
}, io = (e) => e instanceof Uint8Array || ArrayBuffer.isView(e);
function ao(e, t, n) {
	if (t > ma && to("too deep"), typeof e == "number") (!Number.isSafeInteger(e) || e < 0) && to("only unsigned safe integers are allowed"), n.push(no(0, e));
	else if (typeof e == "boolean") n.push(Uint8Array.of(e ? 245 : 244));
	else if (e === null) n.push(Uint8Array.of(246));
	else if (typeof e == "string") {
		let t = _a.encode(e);
		n.push(no(3, t.length), t);
	} else if (io(e)) {
		let t = e instanceof Uint8Array ? e : new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
		n.push(no(2, t.length), t);
	} else if (Array.isArray(e)) {
		n.push(no(4, e.length));
		for (let r of e) ao(r, t + 1, n);
	} else if (e instanceof Map) {
		let r = [...e.entries()];
		r.every(([e]) => typeof e == "string") || to("map keys must be text"), oo(r, t, n);
	} else e && typeof e == "object" && Object.getPrototypeOf(e) === Object.prototype ? oo(Object.entries(e), t, n) : to("unsupported value type");
}
function oo(e, t, n) {
	new Set(e.map(([e]) => e)).size !== e.length && to("duplicate map key");
	let r = e.map(([e, n]) => [co(e, t + 1), co(n, t + 1)]);
	r.sort((e, t) => so(e[0], t[0])), n.push(no(5, r.length));
	for (let [e, t] of r) n.push(e, t);
}
function so(e, t) {
	let n = Math.min(e.length, t.length);
	for (let r = 0; r < n; r++) if (e[r] !== t[r]) return e[r] - t[r];
	return e.length - t.length;
}
function co(e, t) {
	let n = [];
	return ao(e, t, n), ro(n);
}
function lo(e) {
	let t = [];
	return ao(e, 0, t), ro(t);
}
var uo = class {
	constructor(e) {
		this.b = e, this.at = 0, this.items = 0;
	}
	byte() {
		return this.at >= this.b.length && to("truncated"), this.b[this.at++];
	}
	take(e) {
		(!Number.isSafeInteger(e) || e < 0 || this.at + e > this.b.length) && to("truncated");
		let t = this.b.subarray(this.at, this.at + e);
		return this.at += e, t;
	}
	head() {
		let e = this.byte(), t = e >> 5, n = e & 31, r;
		if (n < 24) r = n;
		else if (n === 24) r = this.byte();
		else if (n === 25) {
			let e = this.take(2);
			r = e[0] * 256 + e[1];
		} else if (n === 26) {
			let e = this.take(4);
			r = (e[0] << 24 | e[1] << 16 | e[2] << 8 | e[3]) >>> 0;
		} else if (n === 27) {
			let e = this.take(8), t = (e[0] << 24 | e[1] << 16 | e[2] << 8 | e[3]) >>> 0, n = (e[4] << 24 | e[5] << 16 | e[6] << 8 | e[7]) >>> 0;
			r = t * 4294967296 + n, Number.isSafeInteger(r) || to("integer exceeds safe range");
		} else to("indefinite or reserved length");
		return n === 24 && r < 24 && to("non-canonical length"), n === 25 && r <= 255 && to("non-canonical length"), n === 26 && r <= 65535 && to("non-canonical length"), n === 27 && r <= 0xffffffff && to("non-canonical length"), {
			major: t,
			value: r
		};
	}
	value(e) {
		e > ma && to("too deep"), ++this.items > ha && to("too many items");
		let { major: t, value: n } = this.head();
		if (t === 0) return n;
		if (t === 1 && to("negative integers are not allowed"), t === 2) return Uint8Array.from(this.take(n));
		if (t === 3) {
			let e = this.take(n);
			try {
				return eo.decode(e);
			} catch {
				return to("invalid UTF-8");
			}
		}
		if (t === 4) {
			n > ha - this.items && to("too many items");
			let t = [];
			for (let r = 0; r < n; r++) t.push(this.value(e + 1));
			return t;
		}
		if (t === 5) {
			n > ha - this.items && to("too many items");
			let t = [], r = null;
			for (let i = 0; i < n; i++) {
				this.items++;
				let n = this.at, { major: i } = this.peekHead();
				i !== 3 && to("map keys must be text");
				let a = this.value(e + 1), o = this.b.subarray(n, this.at);
				r && so(r, o) >= 0 && to("map keys not in canonical order"), r = Uint8Array.from(o);
				let s = this.value(e + 1);
				t.push([a, s]);
			}
			let i = {};
			for (let [e, n] of t) (e === "__proto__" || e === "constructor" || e === "prototype") && to("forbidden map key"), Object.defineProperty(i, e, {
				value: n,
				enumerable: !0,
				writable: !1,
				configurable: !0
			});
			return i;
		}
		if (t === 7) {
			if (n === 20) return !1;
			if (n === 21) return !0;
			if (n === 22) return null;
			to("unsupported simple value");
		}
		to("unsupported major type " + t);
	}
	peekHead() {
		let e = this.at, t = this.head();
		return this.at = e, t;
	}
};
function fo(e) {
	let t = e instanceof Uint8Array ? e : new Uint8Array(e), n = function(e) {
		let t = e instanceof Uint8Array ? e : new Uint8Array(e), n = new uo(t), r = n.value(0);
		return n.at !== t.length && to("trailing bytes"), r;
	}(t), r = lo(n);
	return (r.length !== t.length || r.some((e, n) => e !== t[n])) && to("not canonical"), n;
}
// ../media/src/crypto.ts
var po = (e) => fa(e), mo = (e) => tt(e), ho = (e) => new TextEncoder().encode(e), go = Object.freeze({
	manifest: ho("FreeMedia/v1/manifest"),
	data: ho("FreeMedia/v1/data"),
	thumbnail: ho("FreeMedia/v1/thumbnail"),
	hpke: ho("FreeMedia/v1/hpke")
});
function _o(e, t, n) {
	if (!(e instanceof Uint8Array) || e.length !== 32) throw new f("KEY_UNAVAILABLE", "Missing media key");
	if (!(t instanceof Uint8Array) || t.length !== 32) throw new f("INVALID", "Invalid media id");
	return ui(fa, e, t, n, 32);
}
var es = (e, t) => ({
	manifest: _o(e, t, go.manifest),
	data: _o(e, t, go.data),
	thumbnail: _o(e, t, go.thumbnail)
});
function ts(e) {
	if (!Number.isSafeInteger(e) || e < 0) throw new f("INVALID", "Invalid nonce index");
	let t = /* @__PURE__ */ new Uint8Array(12), n = new DataView(t.buffer);
	return n.setUint32(4, Math.floor(e / 4294967296), !1), n.setUint32(8, e >>> 0, !1), t;
}
function ns(e, t, n, r) {
	if (![
		"data",
		"manifest",
		"thumbnail"
	].includes(t)) throw new f("INVALID", "Invalid AAD kind");
	if (!Number.isSafeInteger(r) || r < 0) throw new f("INVALID", "Invalid plaintext length");
	return lo({
		protocol: "FreeMedia",
		v: 1,
		mediaId: e.mediaId,
		bindingId: e.bindingId,
		conversationId: e.conversationId,
		authorId: e.authorId,
		epoch: e.epoch,
		kind: t,
		index: n,
		plaintextLen: r
	});
}
function rs({ key: e, ctx: t, kind: n, index: r, plaintext: i }) {
	let a = i instanceof Uint8Array ? i : new Uint8Array(i);
	return function(e, t, n, r) {
		if (!(e instanceof Uint8Array) || e.length !== 32) throw new f("KEY_UNAVAILABLE", "Missing media key");
		if (!(t instanceof Uint8Array) || t.length !== 12) throw new f("INVALID", "Invalid nonce");
		let i = r instanceof Uint8Array ? r : new Uint8Array(r);
		try {
			let r = ii(e, t, n).encrypt(i);
			if (r.length !== i.length + 16) throw Error("unexpected length");
			return r;
		} catch (e) {
			throw e instanceof f ? e : new f("CORRUPT", "Encryption failed");
		}
	}(e, ts(r), ns(t, n, r, a.length), a);
}
function is({ key: e, ctx: t, kind: n, index: r, ciphertext: i, plaintextLen: a }) {
	let o = function(e, t, n, r) {
		if (!(e instanceof Uint8Array) || e.length !== 32) throw new f("KEY_UNAVAILABLE", "Missing media key");
		if (!(t instanceof Uint8Array) || t.length !== 12) throw new f("INVALID", "Invalid nonce");
		let i = r instanceof Uint8Array ? r : new Uint8Array(r);
		if (i.length < 16) throw new f("CORRUPT", "Ciphertext too short");
		try {
			return ii(e, t, n).decrypt(i);
		} catch {
			throw new f("CORRUPT", "Authenticated decryption failed");
		}
	}(e, ts(r), ns(t, n, r, a), i);
	if (o.length !== a) throw new f("CORRUPT", "Plaintext length mismatch");
	return o;
}
// ../media/src/protocol.ts
var as = Uint8Array.of(70, 77, 79, 66), os = Object.freeze({
	shard: 1,
	manifest: 2,
	thumbnail: 3,
	envelope: 4
});
Object.freeze({
	1: "shard",
	2: "manifest",
	3: "thumbnail",
	4: "envelope"
});
var ss = "0ec077312ec9305646932a55485299c5b26efa7c966ff2d29779eacd6d276f7b", cs = ms(ss), ls = Object.freeze({
	1: 1048576,
	2: 262160,
	3: 32784,
	4: 524288
}), us = Object.freeze({
	imageBytes: 20971520,
	fileBytes: 0x6400000,
	dataShardCapacityChoices: [
		32768,
		131072,
		524288
	],
	maxDataShards: 200,
	maxShardObjects: 250,
	maxStripeData: 8,
	maxStripeParity: 2,
	maxSaltCopies: 1,
	thumbnailBytes: 32768,
	thumbnailEdge: 512,
	maxPixels: 4e7,
	maxEdge: 16384,
	maxFilenameBytes: 255,
	maxEnvelopes: 256,
	activeTransfers: 2,
	maxPrepTasks: 3,
	cacheBytes: 536870912,
	probeDailyBytes: 52428800,
	repairDailyBytes: 0x6400000,
	senderRetentionDays: 30,
	custodianRetentionDays: 30,
	custodianQuotaBytes: 0x80000000,
	requestTimeoutMs: 3e4
}), ds = us.dataShardCapacityChoices, fs = [
	/^image\/(png|jpeg|gif|webp)$/,
	/^audio\/(webm|ogg|mpeg|mp4)$/,
	/^video\/(mp4|webm)$/,
	/^application\/(pdf|octet-stream|zip)$/,
	/^text\/plain$/
], ps = /^(image\/svg|text\/html|application\/javascript|text\/javascript|application\/xhtml)/;
function ms(e) {
	if (typeof e != "string" || e.length % 2 || !/^[0-9a-fA-F]*$/.test(e)) throw new f("INVALID", "Invalid hex");
	let t = new Uint8Array(e.length / 2);
	for (let n = 0; n < t.length; n++) t[n] = parseInt(e.slice(n * 2, n * 2 + 2), 16);
	return t;
}
function hs(e) {
	let t = "";
	for (let n of e) t += n.toString(16).padStart(2, "0");
	return t;
}
var gs = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
function _s(e) {
	let t = e instanceof Uint8Array ? e : new Uint8Array(e), n = "", r = 0;
	for (; r + 2 < t.length; r += 3) {
		let e = t[r] << 16 | t[r + 1] << 8 | t[r + 2];
		n += gs[e >> 18] + gs[e >> 12 & 63] + gs[e >> 6 & 63] + gs[e & 63];
	}
	let i = t.length - r;
	if (i === 1) {
		let e = t[r] << 16;
		n += gs[e >> 18] + gs[e >> 12 & 63];
	} else if (i === 2) {
		let e = t[r] << 16 | t[r + 1] << 8;
		n += gs[e >> 18] + gs[e >> 12 & 63] + gs[e >> 6 & 63];
	}
	return n;
}
function ec(e) {
	if (typeof e != "string" || /[^A-Za-z0-9_-]/.test(e) || e.length % 4 == 1) throw new f("INVALID", "Invalid base64url");
	let t = [], n = 0, r = 0;
	for (let i of e) {
		let e = gs.indexOf(i);
		if (e < 0) throw new f("INVALID", "Invalid base64url");
		n = n << 6 | e, (r += 6) >= 8 && (r -= 8, t.push(n >> r & 255));
	}
	if (r && n & (1 << r) - 1) throw new f("INVALID", "Non-canonical base64url");
	return Uint8Array.from(t);
}
var tc = (e, t) => e instanceof Uint8Array && t instanceof Uint8Array && e.length === t.length && e.every((e, n) => e === t[n]);
function nc(...e) {
	let t = 0;
	for (let n of e) t += n.length;
	let n = new Uint8Array(t), r = 0;
	for (let t of e) n.set(t, r), r += t.length;
	return n;
}
function rc(e) {
	let t = ls[e];
	if (!t) throw new f("INVALID", "Unknown object kind");
	return t;
}
function ic(e, t) {
	let n = rc(e), r = t instanceof Uint8Array ? t : new Uint8Array(t);
	if (!r.length || r.length > n) throw new f("TOO_LARGE", "Object exceeds kind limit");
	let i = /* @__PURE__ */ new Uint8Array(42);
	return i.set(as, 0), i[4] = 1, i[5] = e, new DataView(i.buffer).setUint32(6, r.length, !1), i.set(po(r), 10), i;
}
function ac(e, t = cs) {
	return A(nc(t, e));
}
function oc(e, t, n = cs) {
	let r = t instanceof Uint8Array ? t : new Uint8Array(t), i = ic(e, r);
	return {
		ref: {
			code: Uint8Array.from(n),
			key: ac(i, n),
			kind: e,
			len: r.length,
			hash: po(r)
		},
		params: i,
		state: r
	};
}
function sc(e) {
	if (!e || typeof e != "object" || Array.isArray(e)) throw new f("INVALID", "Invalid object ref");
	let t = e.code instanceof Uint8Array ? e.code : Uint8Array.from(e.code || []), n = e.key instanceof Uint8Array ? e.key : Uint8Array.from(e.key || []), r = e.hash instanceof Uint8Array ? e.hash : Uint8Array.from(e.hash || []), i = e.kind, a = e.len;
	if (t.length !== 32 || n.length !== 32 || r.length !== 32) throw new f("INVALID", "Invalid object ref bytes");
	if (!Number.isInteger(i) || !ls[i] || !Number.isSafeInteger(a) || a <= 0 || a > ls[i]) throw new f("INVALID", "Invalid object ref kind/length");
	return {
		code: t,
		key: n,
		kind: i,
		len: a,
		hash: r
	};
}
function cc(e, t, n = cs) {
	let r = sc(e), i = t instanceof Uint8Array ? t : new Uint8Array(t);
	if (!tc(r.code, n)) throw new f("UNSUPPORTED", "Unapproved object code hash");
	if (i.length !== r.len) throw new f("CORRUPT", "Object length mismatch");
	if (!tc(po(i), r.hash)) throw new f("CORRUPT", "Object hash mismatch");
	let a = ic(r.kind, i);
	if (!tc(ac(a, r.code), r.key)) throw new f("CORRUPT", "Object key mismatch");
	return a;
}
function lc(e) {
	let t = sc(e);
	return {
		code: t.code,
		key: t.key,
		kind: t.kind,
		len: t.len,
		hash: t.hash
	};
}
function uc(e, t = cs) {
	if (!e || typeof e != "object" || Array.isArray(e)) throw new f("INVALID", "Invalid object ref");
	if (Object.keys(e).sort().join(",") !== "code,hash,key,kind,len") throw new f("INVALID", "Unexpected object ref fields");
	let n = sc({
		...e,
		code: e.code ?? t
	});
	if (!tc(n.code, t)) throw new f("UNSUPPORTED", "Unexpected object code");
	return n;
}
var dc = (e) => _s(sc(e).key);
function fc(e) {
	if (typeof e != "string" || e.length > 100 || ps.test(e) || !fs.some((t) => t.test(e))) throw new f("UNSUPPORTED", "Unsupported attachment type");
	return e;
}
function pc(e) {
	if (typeof e != "string" || !e || /[\u0000-\u001f\u007f]/.test(e) || e.length > 255) throw new f("INVALID", "Invalid filename");
	if (new TextEncoder().encode(e).length > us.maxFilenameBytes) throw new f("INVALID", "Filename too long");
	return e;
}
function mc(e, t) {
	if (e == null && t == null) return {
		width: null,
		height: null
	};
	if (!Number.isSafeInteger(e) || !Number.isSafeInteger(t) || e <= 0 || t <= 0) throw new f("INVALID", "Invalid image dimensions");
	if (e > us.maxEdge || t > us.maxEdge || e * t > us.maxPixels) throw new f("TOO_LARGE", "Image dimensions exceed limits");
	return {
		width: e,
		height: t
	};
}
function hc(e) {
	if (!e || typeof e != "object" || Array.isArray(e)) throw new f("INVALID", "Invalid media descriptor");
	let t = [
		"v",
		"mode",
		"mediaId",
		"bindingId",
		"conversationId",
		"authorId",
		"epoch",
		"manifest",
		"profile",
		"dek"
	];
	for (let n of Object.keys(e)) if (!t.includes(n)) throw new f("INVALID", "Unexpected descriptor field");
	if (e.v !== 1) throw new f("UNSUPPORTED", "Unsupported descriptor version");
	if (!["public", "private"].includes(e.mode)) throw new f("INVALID", "Invalid descriptor mode");
	let n = (e, t) => {
		if (!(e instanceof Uint8Array) || t && e.length !== t) throw new f("INVALID", "Invalid descriptor bytes");
		return e;
	}, r = n(e.mediaId, 32), i = n(e.bindingId, 32), a = n(e.conversationId), o = n(e.authorId);
	if (!a.length || a.length > 256 || !o.length || o.length > 256) throw new f("INVALID", "Invalid conversation or author id");
	if (!Number.isSafeInteger(e.epoch) || e.epoch < 0) throw new f("INVALID", "Invalid epoch");
	let s = sc(e.manifest);
	if (s.kind !== os.manifest) throw new f("INVALID", "Descriptor manifest kind mismatch");
	let c = e.profile;
	if (e.mode === "public") {
		if (c !== "fm-public-v1" || e.dek !== void 0) throw new f("INVALID", "Public descriptor cannot carry a key");
	} else if (c !== "fm-aesgcm-v1" || !(e.dek instanceof Uint8Array) || e.dek.length !== 32) throw new f("INVALID", "Private descriptor requires a 32-byte key");
	return {
		v: 1,
		mode: e.mode,
		mediaId: r,
		bindingId: i,
		conversationId: a,
		authorId: o,
		epoch: e.epoch,
		manifest: s,
		profile: c,
		...e.mode === "private" ? { dek: e.dek } : {}
	};
}
function gc(e) {
	let t = hc(e);
	return lo({
		v: t.v,
		mode: t.mode,
		mediaId: t.mediaId,
		bindingId: t.bindingId,
		conversationId: t.conversationId,
		authorId: t.authorId,
		epoch: t.epoch,
		manifest: lc(t.manifest),
		profile: t.profile,
		...t.mode === "private" ? { dek: t.dek } : {}
	});
}
var _c = /* @__PURE__ */ new Uint8Array(512), el = /* @__PURE__ */ new Uint8Array(256);
{
	let e = 1;
	for (let t = 0; t < 255; t++) _c[t] = e, el[e] = t, (e <<= 1) & 256 && (e ^= 285);
	for (let e = 255; e < 512; e++) _c[e] = _c[e - 255];
}
function tl(e, t) {
	return !e || !t ? 0 : _c[el[e] + el[t]];
}
function nl(e) {
	if (!e) throw new f("INVALID", "GF inverse of zero");
	return _c[255 - el[e]];
}
function rl(e) {
	let t = e.length, n = e.map((e, n) => [...e, ...Array.from({ length: t }, (e, t) => +(n === t))]);
	for (let e = 0; e < t; e++) {
		let r = e;
		for (; r < t && !n[r][e];) r++;
		if (r === t) throw new f("INVALID", "Singular matrix");
		r !== e && ([n[r], n[e]] = [n[e], n[r]]);
		let i = nl(n[e][e]);
		for (let r = 0; r < 2 * t; r++) n[e][r] = tl(n[e][r], i);
		for (let r = 0; r < t; r++) {
			if (r === e || !n[r][e]) continue;
			let i = n[r][e];
			for (let a = 0; a < 2 * t; a++) n[r][a] ^= tl(i, n[e][a]);
		}
	}
	return n.map((e) => e.slice(t));
}
function il(e, t) {
	if (!Number.isInteger(e) || e < 1 || e > 255 || !Number.isInteger(t) || t < 0 || e + t > 255) throw new f("INVALID", "Invalid RS stripe shape");
	let n = e + t, r = [];
	for (let t = 0; t < n; t++) {
		let n = [];
		for (let r = 0; r < e; r++) n.push(r === 0 ? 1 : al(t, r));
		r.push(n);
	}
	let i = rl(r.slice(0, e)), a = [];
	for (let t = 0; t < n; t++) {
		let n = [];
		for (let a = 0; a < e; a++) {
			let o = 0;
			for (let n = 0; n < e; n++) o ^= tl(r[t][n], i[n][a]);
			n.push(o);
		}
		a.push(n);
	}
	return a;
}
function al(e, t) {
	let n = 1, r = e, i = t;
	for (; i > 0;) i & 1 && (n = tl(n, r)), r = tl(r, r), i >>= 1;
	return n;
}
function ol(e, t) {
	let n = e.length;
	if (!Number.isInteger(n) || n < 1 || !Number.isInteger(t) || t < 0 || t > 2 || t > n) throw new f("INVALID", "Invalid RS stripe shape");
	if (!e.length) throw new f("INVALID", "No data shards");
	let r = e[0].length;
	if (!r || !e.every((e) => e.length === r)) throw new f("INVALID", "Shard length mismatch");
	let i = il(n, t), a = [];
	for (let o = 0; o < t; o++) {
		let t = i[n + o], s = new Uint8Array(r);
		for (let i = 0; i < n; i++) {
			let n = t[i];
			if (!n) continue;
			let a = e[i];
			for (let e = 0; e < r; e++) s[e] ^= tl(n, a[e]);
		}
		a.push(s);
	}
	return a;
}
function sl(e, t, n) {
	let r = e + t;
	if (!Number.isInteger(e) || e < 1 || e > 8 || !Number.isInteger(t) || t < 0 || t > 2 || t > e) throw new f("INVALID", "Invalid RS stripe shape");
	let i = [...n.keys()].filter((e) => Number.isInteger(e) && e >= 0 && e < r).sort((e, t) => e - t);
	if (i.length < e) throw new f("INSUFFICIENT_SHARDS", "Not enough valid shards to reconstruct stripe");
	if (new Set(i).size !== i.length || n.size !== i.length) throw new f("INVALID", "Duplicate or invalid shard index");
	let a = n.get(i[0]).length;
	for (let e of i) if (n.get(e).length !== a) throw new f("INVALID", "Shard length mismatch");
	let o = il(e, t), s = rl(i.slice(0, e).map((e) => o[e])), c = /* @__PURE__ */ new Map();
	for (let t of i.slice(0, e)) c.set(t, n.get(t));
	for (let t = 0; t < r; t++) {
		if (c.has(t)) continue;
		let r = [];
		for (let n = 0; n < e; n++) {
			let i = 0;
			for (let r = 0; r < e; r++) i ^= tl(o[t][r], s[r][n]);
			r.push(i);
		}
		let l = new Uint8Array(a);
		for (let t = 0; t < e; t++) {
			let e = r[t];
			if (!e) continue;
			let o = n.get(i[t]);
			for (let t = 0; t < a; t++) l[t] ^= tl(e, o[t]);
		}
		c.set(t, l);
	}
	return c;
}
// ../media/src/manifest.ts
var cl = "fm-rs-gf256-v1", ll = [
	"k",
	"m",
	"slots"
], ul = ["ref", "salt"], dl = [
	"fileHash",
	"height",
	"mediaId",
	"mime",
	"mode",
	"name",
	"originalSize",
	"rs",
	"shardCapacity",
	"stripes",
	"v",
	"width"
], fl = [
	"height",
	"mime",
	"ref",
	"size",
	"width"
];
function pl(e, t) {
	return 16 + e + (t === "private" ? 16 : 0);
}
function ml(e, t) {
	return e + (t === "private" ? 16 : 0);
}
function hl(e) {
	if (!(e instanceof Uint8Array)) throw new f("INVALID", "Manifest is not bytes");
	if (!e.length || e.length > 262144) throw new f("TOO_LARGE", "Manifest exceeds limit");
	let t = fo(e);
	if (!t || typeof t != "object" || Array.isArray(t)) throw new f("INVALID", "Invalid manifest");
	let n = Object.keys(t), r = t.thumbnail ? [...dl, "thumbnail"] : [...dl];
	if (n.length !== r.length || !r.every((e) => Object.hasOwn(t, e))) throw new f("INVALID", "Unexpected manifest fields");
	return function(e) {
		if (e.v !== 1) throw new f("UNSUPPORTED", "Unsupported manifest version");
		if (!["public", "private"].includes(e.mode)) throw new f("INVALID", "Invalid manifest mode");
		if (!(e.mediaId instanceof Uint8Array) || e.mediaId.length !== 32) throw new f("INVALID", "Invalid media id");
		if (!Number.isSafeInteger(e.originalSize) || e.originalSize <= 0 || e.originalSize > us.fileBytes) throw new f("TOO_LARGE", "File size exceeds policy limit");
		let t = e.shardCapacity;
		if (!ds.includes(t)) throw new f("INVALID", "Unsupported shard capacity");
		if (!(e.fileHash instanceof Uint8Array) || e.fileHash.length !== 32) throw new f("INVALID", "Invalid file hash");
		pc(e.name), fc(e.mime);
		let { width: n, height: r } = mc(e.width, e.height);
		if (e.rs !== "fm-rs-gf256-v1") throw new f("UNSUPPORTED", "Unsupported erasure profile");
		if (!Array.isArray(e.stripes) || !e.stripes.length) throw new f("INVALID", "Manifest has no stripes");
		let i = Math.ceil(e.originalSize / t);
		if (i < 1 || i > us.maxDataShards) throw new f("INVALID", "Invalid data shard count");
		let a = Math.ceil(i / us.maxStripeData);
		if (e.stripes.length !== a) throw new f("INVALID", "Wrong stripe count");
		let o = /* @__PURE__ */ new Set(), s = /* @__PURE__ */ new Set(), c = 0, l = i, u = [];
		for (let n of e.stripes) {
			if (!n || typeof n != "object" || Array.isArray(n)) throw new f("INVALID", "Invalid stripe");
			if (Object.keys(n).length !== ll.length || !ll.every((e) => Object.hasOwn(n, e))) throw new f("INVALID", "Unexpected stripe fields");
			let r = Math.min(us.maxStripeData, l), i = Math.min(us.maxStripeParity, r);
			if (n.k !== r || n.m !== i) throw new f("INVALID", "Invalid stripe shape");
			if (!Array.isArray(n.slots) || n.slots.length !== n.k + n.m) throw new f("INVALID", "Wrong slot count");
			let a = [];
			for (let r of n.slots) {
				if (!r || typeof r != "object" || Array.isArray(r)) throw new f("INVALID", "Invalid slot");
				if (Object.keys(r).length !== ul.length || !ul.every((e) => Object.hasOwn(r, e))) throw new f("INVALID", "Unexpected slot fields");
				if (!(r.salt instanceof Uint8Array) || r.salt.length !== 16) throw new f("INVALID", "Invalid salt");
				let n = uc(r.ref);
				if (n.kind !== os.shard) throw new f("INVALID", "Shard ref kind mismatch");
				if (n.len !== pl(t, e.mode)) throw new f("INVALID", "Shard length mismatch");
				let i = [...n.key].map((e) => e.toString(16).padStart(2, "0")).join("");
				if (o.has(i)) throw new f("INVALID", "Duplicate object reference in manifest");
				o.add(i);
				let c = [...r.salt].map((e) => e.toString(16).padStart(2, "0")).join("");
				if (s.has(c)) throw new f("INVALID", "Duplicate salt in manifest");
				s.add(c), a.push({
					salt: r.salt,
					ref: n
				});
			}
			c += n.k + n.m, u.push({
				k: n.k,
				m: n.m,
				slots: a
			}), l -= r;
		}
		if (l !== 0) throw new f("INVALID", "Stripe data count mismatch");
		if (c > us.maxShardObjects) throw new f("TOO_LARGE", "Too many shard objects");
		let d = {
			v: 1,
			mode: e.mode,
			mediaId: e.mediaId,
			originalSize: e.originalSize,
			shardCapacity: t,
			fileHash: e.fileHash,
			name: e.name,
			mime: e.mime,
			width: n,
			height: r,
			rs: cl,
			stripes: u
		};
		return e.thumbnail !== void 0 && (d.thumbnail = function(e, t) {
			if (!e || typeof e != "object" || Array.isArray(e)) throw new f("INVALID", "Invalid thumbnail entry");
			if (Object.keys(e).length !== fl.length || !fl.every((t) => Object.hasOwn(e, t))) throw new f("INVALID", "Unexpected thumbnail fields");
			if (!/^image\/(png|jpeg|webp)$/.test(e.mime)) throw new f("UNSUPPORTED", "Unsupported thumbnail type");
			if (!Number.isSafeInteger(e.width) || !Number.isSafeInteger(e.height) || e.width <= 0 || e.height <= 0) throw new f("INVALID", "Invalid thumbnail dimensions");
			if (e.width > us.thumbnailEdge || e.height > us.thumbnailEdge || e.width * e.height > us.maxPixels) throw new f("TOO_LARGE", "Thumbnail dimensions exceed limits");
			if (!Number.isSafeInteger(e.size) || e.size <= 0 || e.size > us.thumbnailBytes) throw new f("INVALID", "Invalid thumbnail size");
			let n = uc(e.ref);
			if (n.kind !== os.thumbnail) throw new f("INVALID", "Thumbnail ref kind mismatch");
			if (n.len !== ml(e.size, t)) throw new f("INVALID", "Thumbnail length mismatch");
			if (n.len > rc(os.thumbnail)) throw new f("TOO_LARGE", "Thumbnail object too large");
			return {
				ref: n,
				mime: e.mime,
				width: e.width,
				height: e.height,
				size: e.size
			};
		}(e.thumbnail, e.mode)), d;
	}(t);
}
function gl(e, t, n = {}) {
	if (e.mode !== t.mode) throw new f("INVALID", "Manifest/descriptor mode mismatch");
	if (!_l(e.mediaId, t.mediaId)) throw new f("INVALID", "Manifest/descriptor media id mismatch");
	let r = e.mode === "private" ? "fm-aesgcm-v1" : "fm-public-v1";
	if (t.profile !== r) throw new f("INVALID", "Descriptor profile mismatch");
	if (n.mode && n.mode !== e.mode) throw new f("INVALID", "Unexpected media mode");
	if (t.manifest.kind !== os.manifest) throw new f("INVALID", "Descriptor manifest ref kind mismatch");
	return !0;
}
var _l = (e, t) => e.length === t.length && e.every((e, n) => e === t[n]);
// ../media/src/reference.ts
function eu(e) {
	let t = hc(e), n = {
		kind: "media",
		v: 1,
		binding: _s(t.bindingId),
		descriptor: _s(gc(t))
	};
	if (new TextEncoder().encode(JSON.stringify(n)).length > 4096) throw new f("TOO_LARGE", "Media reference exceeds record budget");
	return n;
}
function tu(e) {
	if (!e || typeof e != "object" || Array.isArray(e)) throw new f("INVALID", "Invalid media reference");
	if (Object.keys(e).length !== 4 || ![
		"binding",
		"descriptor",
		"kind",
		"v"
	].every((t) => Object.hasOwn(e, t))) throw new f("INVALID", "Unexpected media reference fields");
	if (e.kind !== "media" || e.v !== 1) throw new f("UNSUPPORTED", "Unsupported media reference version");
	if (new TextEncoder().encode(JSON.stringify(e)).length > 4096) throw new f("TOO_LARGE", "Media reference exceeds record budget");
	let t = function(e) {
		let t = fo(e), n = Object.keys(t).sort(), r = [
			"authorId",
			"bindingId",
			"conversationId",
			"epoch",
			"manifest",
			"mediaId",
			"mode",
			"profile",
			"v"
		], i = t.mode === "private" ? [...r, "dek"].sort() : r;
		if (n.join(",") !== i.join(",")) throw new f("INVALID", "Unexpected descriptor fields");
		return hc({
			...t,
			manifest: uc(t.manifest)
		});
	}(ec(e.descriptor)), n = ec(e.binding);
	if (n.length !== 32 || !n.every((e, n) => e === t.bindingId[n])) throw new f("INVALID", "Media binding mismatch");
	return t;
}
// ../media/src/prepare.ts
var nu = new TextEncoder(), ru = (e, t) => {
	if (e instanceof Uint8Array) return e;
	if (typeof e == "string") return nu.encode(e);
	throw new f("INVALID", "Invalid " + t);
};
function iu(e, t = {}) {
	if (!e || typeof e != "object") throw new f("INVALID", "Missing file");
	let n = e.bytes instanceof Uint8Array ? e.bytes : new Uint8Array(e.bytes || []);
	if (!n.length) throw new f("INVALID", "Empty file is not allowed");
	let r = fc(e.mime), i = pc(e.name), a = r.startsWith("image/"), o = Math.min(a ? us.imageBytes : us.fileBytes, t.maxBytes && Number.isSafeInteger(t.maxBytes) ? t.maxBytes : 1e400);
	if (n.length > o) throw new f("TOO_LARGE", "File exceeds size limit");
	let s = mc(e.width === void 0 ? null : e.width, e.height === void 0 ? null : e.height);
	a && (s.width == null || s.height);
	let c = t.mode;
	if (!["public", "private"].includes(c)) throw new f("INVALID", "Invalid media mode");
	let l = ru(t.conversationId, "conversationId"), u = ru(t.authorId, "authorId");
	if (!l.length || !u.length) throw new f("INVALID", "Missing conversation context");
	if (!Number.isSafeInteger(t.epoch) || t.epoch < 0) throw new f("INVALID", "Missing epoch");
	let d = t.random || mo, p = t.mediaId || d(32), m = t.bindingId || d(32), h;
	if (p.length !== 32 || m.length !== 32) throw new f("INVALID", "Invalid media/binding id");
	if (c === "private") {
		if ((h = t.dek || d(32)).length !== 32) throw new f("INVALID", "Invalid media key");
	} else if (t.dek !== void 0) throw new f("INVALID", "Public media cannot carry a key");
	let g = function(e) {
		if (!Number.isSafeInteger(e) || e <= 0) throw new f("INVALID", "Empty file");
		for (let t of ds) if (Math.ceil(e / t) <= us.maxStripeData) return t;
		return ds.at(-1);
	}(n.length), _ = Math.ceil(n.length / g);
	if (_ > us.maxDataShards) throw new f("TOO_LARGE", "Too many data shards");
	let v = c === "private" ? es(h, p) : null, y = {
		mediaId: p,
		bindingId: m,
		conversationId: l,
		authorId: u,
		epoch: t.epoch
	}, b = function(e) {
		if (!e) return null;
		if (!(e.bytes instanceof Uint8Array)) throw new f("INVALID", "Invalid thumbnail bytes");
		if (!e.bytes.length || e.bytes.length > us.thumbnailBytes) throw new f("TOO_LARGE", "Thumbnail exceeds limit");
		if (!/^image\/(png|jpeg|webp)$/.test(e.mime || "")) throw new f("UNSUPPORTED", "Unsupported thumbnail type");
		let { width: t, height: n } = mc(e.width, e.height);
		if (t == null || t > us.thumbnailEdge || n > us.thumbnailEdge) throw new f("TOO_LARGE", "Thumbnail dimensions exceed limit");
		return {
			bytes: e.bytes,
			mime: e.mime,
			width: t,
			height: n
		};
	}(e.thumbnail);
	if (b && b.bytes.length > us.thumbnailBytes) throw new f("TOO_LARGE", "Thumbnail too large");
	let x = [], S = [], C = /* @__PURE__ */ new Set(), w = () => {
		for (let e = 0; e < 8; e++) {
			let e = d(16), t = hs(e);
			if (!C.has(t)) return C.add(t), e;
		}
		throw new f("INVALID", "Could not allocate unique salt");
	}, T = new Uint8Array(g), ee = 0, te = 0, E;
	for (; ee < _;) {
		let e = Math.min(us.maxStripeData, _ - ee), t = Math.min(us.maxStripeParity, e), r = [];
		for (let t = 0; t < e; t++) {
			let e = ee + t, i = e * g;
			T.fill(0);
			let a = n.subarray(i, Math.min(n.length, i + g)), o;
			if (T.set(a, 0), c === "private") {
				if (o = rs({
					key: v.data,
					ctx: y,
					kind: "data",
					index: e,
					plaintext: T
				}), o.length !== g + 16) throw new f("INVALID", "Unexpected encrypted shard length");
			} else o = Uint8Array.from(T);
			r.push(o);
		}
		let i = ol(r, t), a = [...r, ...i], o = [];
		for (let e = 0; e < a.length; e++) {
			let t = w(), n = nc(t, a[e]), r = oc(os.shard, n);
			o.push({
				salt: t,
				ref: r.ref
			}), x.push({
				role: "shard",
				stripe: te,
				slot: e,
				...r
			});
		}
		S.push({
			k: e,
			m: t,
			slots: o
		}), ee += e, te++;
	}
	if (b) {
		let e = b.bytes;
		if (c === "private" && (e = rs({
			key: v.thumbnail,
			ctx: y,
			kind: "thumbnail",
			index: 0,
			plaintext: b.bytes
		}), e.length !== ml(b.bytes.length, c))) throw new f("INVALID", "Unexpected thumbnail state length");
		let t = oc(os.thumbnail, e);
		if (t.ref.len > us.thumbnailBytes + 16) throw new f("TOO_LARGE", "Thumbnail object too large");
		E = {
			ref: t.ref,
			mime: b.mime,
			width: b.width,
			height: b.height,
			size: b.bytes.length
		}, x.push({
			role: "thumbnail",
			...t
		});
	}
	let ne = {
		v: 1,
		mode: c,
		mediaId: p,
		originalSize: n.length,
		shardCapacity: g,
		fileHash: po(n),
		name: i,
		mime: r,
		width: s.width,
		height: s.height,
		rs: cl,
		stripes: S,
		...E ? { thumbnail: E } : {}
	}, re = function(e) {
		return lo(function(e) {
			let t = e.stripes.map((e) => ({
				k: e.k,
				m: e.m,
				slots: e.slots.map((e) => ({
					salt: e.salt,
					ref: lc(e.ref)
				}))
			})), n = {
				v: 1,
				mode: e.mode,
				mediaId: e.mediaId,
				originalSize: e.originalSize,
				shardCapacity: e.shardCapacity,
				fileHash: e.fileHash,
				name: e.name,
				mime: e.mime,
				width: e.width,
				height: e.height,
				rs: cl,
				stripes: t
			};
			return e.thumbnail && (n.thumbnail = {
				ref: lc(e.thumbnail.ref),
				mime: e.thumbnail.mime,
				width: e.thumbnail.width,
				height: e.thumbnail.height,
				size: e.thumbnail.size
			}), n;
		}(e));
	}(ne);
	if (re.length > 262144) throw new f("TOO_LARGE", "Manifest too large");
	hl(re);
	let ie = re;
	if (c === "private" && (ie = rs({
		key: v.manifest,
		ctx: y,
		kind: "manifest",
		index: 0,
		plaintext: re
	})).length !== function(e, t) {
		return e + (t === "private" ? 16 : 0);
	}(re.length, c)) throw new f("INVALID", "Unexpected manifest state length");
	let ae = oc(os.manifest, ie);
	x.push({
		role: "manifest",
		...ae
	});
	let oe = hc({
		v: 1,
		mode: c,
		mediaId: p,
		bindingId: m,
		conversationId: l,
		authorId: u,
		epoch: t.epoch,
		manifest: ae.ref,
		profile: c === "private" ? "fm-aesgcm-v1" : "fm-public-v1",
		...c === "private" ? { dek: h } : {}
	});
	return {
		mode: c,
		descriptor: oe,
		descriptorBytes: gc(oe),
		mediaId: p,
		bindingId: m,
		manifest: ne,
		manifestPlainLen: re.length,
		fileHash: ne.fileHash,
		originalSize: n.length,
		objects: x,
		jobId: _s(m)
	};
}
// ../../node_modules/.pnpm/flatbuffers@25.9.23/node_modules/flatbuffers/mjs/constants.js
var au = e((() => {})), 
// ../../node_modules/.pnpm/flatbuffers@25.9.23/node_modules/flatbuffers/mjs/utils.js
ou, su, cu, lu, uu = e((() => {
	ou = /* @__PURE__ */ new Int32Array(2), su = new Float32Array(ou.buffer), cu = new Float64Array(ou.buffer), lu = new Uint16Array(new Uint8Array([1, 0]).buffer)[0] === 1;
})), 
// ../../node_modules/.pnpm/flatbuffers@25.9.23/node_modules/flatbuffers/mjs/encoding.js
du, fu = e((() => {
	{
		let e = du ||= {};
		e[e.UTF8_BYTES = 1] = "UTF8_BYTES", e[e.UTF16_STRING = 2] = "UTF16_STRING";
	}
})), 
// ../../node_modules/.pnpm/flatbuffers@25.9.23/node_modules/flatbuffers/mjs/byte-buffer.js
pu, mu = e((() => {
	au(), fu(), uu(), pu = class e {
		constructor(e) {
			this.bytes_ = e, this.position_ = 0, this.text_decoder_ = new TextDecoder();
		}
		static allocate(t) {
			return new e(new Uint8Array(t));
		}
		clear() {
			this.position_ = 0;
		}
		bytes() {
			return this.bytes_;
		}
		position() {
			return this.position_;
		}
		setPosition(e) {
			this.position_ = e;
		}
		capacity() {
			return this.bytes_.length;
		}
		readInt8(e) {
			return this.readUint8(e) << 24 >> 24;
		}
		readUint8(e) {
			return this.bytes_[e];
		}
		readInt16(e) {
			return this.readUint16(e) << 16 >> 16;
		}
		readUint16(e) {
			return this.bytes_[e] | this.bytes_[e + 1] << 8;
		}
		readInt32(e) {
			return this.bytes_[e] | this.bytes_[e + 1] << 8 | this.bytes_[e + 2] << 16 | this.bytes_[e + 3] << 24;
		}
		readUint32(e) {
			return this.readInt32(e) >>> 0;
		}
		readInt64(e) {
			return BigInt.asIntN(64, BigInt(this.readUint32(e)) + (BigInt(this.readUint32(e + 4)) << BigInt(32)));
		}
		readUint64(e) {
			return BigInt.asUintN(64, BigInt(this.readUint32(e)) + (BigInt(this.readUint32(e + 4)) << BigInt(32)));
		}
		readFloat32(e) {
			return ou[0] = this.readInt32(e), su[0];
		}
		readFloat64(e) {
			return ou[+!lu] = this.readInt32(e), ou[+!!lu] = this.readInt32(e + 4), cu[0];
		}
		writeInt8(e, t) {
			this.bytes_[e] = t;
		}
		writeUint8(e, t) {
			this.bytes_[e] = t;
		}
		writeInt16(e, t) {
			this.bytes_[e] = t, this.bytes_[e + 1] = t >> 8;
		}
		writeUint16(e, t) {
			this.bytes_[e] = t, this.bytes_[e + 1] = t >> 8;
		}
		writeInt32(e, t) {
			this.bytes_[e] = t, this.bytes_[e + 1] = t >> 8, this.bytes_[e + 2] = t >> 16, this.bytes_[e + 3] = t >> 24;
		}
		writeUint32(e, t) {
			this.bytes_[e] = t, this.bytes_[e + 1] = t >> 8, this.bytes_[e + 2] = t >> 16, this.bytes_[e + 3] = t >> 24;
		}
		writeInt64(e, t) {
			this.writeInt32(e, Number(BigInt.asIntN(32, t))), this.writeInt32(e + 4, Number(BigInt.asIntN(32, t >> BigInt(32))));
		}
		writeUint64(e, t) {
			this.writeUint32(e, Number(BigInt.asUintN(32, t))), this.writeUint32(e + 4, Number(BigInt.asUintN(32, t >> BigInt(32))));
		}
		writeFloat32(e, t) {
			su[0] = t, this.writeInt32(e, ou[0]);
		}
		writeFloat64(e, t) {
			cu[0] = t, this.writeInt32(e, ou[+!lu]), this.writeInt32(e + 4, ou[+!!lu]);
		}
		getBufferIdentifier() {
			if (this.bytes_.length < this.position_ + 4 + 4) throw Error("FlatBuffers: ByteBuffer is too short to contain an identifier.");
			let e = "";
			for (let t = 0; t < 4; t++) e += String.fromCharCode(this.readInt8(this.position_ + 4 + t));
			return e;
		}
		__offset(e, t) {
			let n = e - this.readInt32(e);
			return t < this.readInt16(n) ? this.readInt16(n + t) : 0;
		}
		__union(e, t) {
			return e.bb_pos = t + this.readInt32(t), e.bb = this, e;
		}
		__string(e, t) {
			e += this.readInt32(e);
			let n = this.readInt32(e);
			e += 4;
			let r = this.bytes_.subarray(e, e + n);
			return t === du.UTF8_BYTES ? r : this.text_decoder_.decode(r);
		}
		__union_with_string(e, t) {
			return typeof e == "string" ? this.__string(t) : this.__union(e, t);
		}
		__indirect(e) {
			return e + this.readInt32(e);
		}
		__vector(e) {
			return e + this.readInt32(e) + 4;
		}
		__vector_len(e) {
			return this.readInt32(e + this.readInt32(e));
		}
		__has_identifier(e) {
			if (e.length != 4) throw Error("FlatBuffers: file identifier must be length 4");
			for (let t = 0; t < 4; t++) if (e.charCodeAt(t) != this.readInt8(this.position() + 4 + t)) return !1;
			return !0;
		}
		createScalarList(e, t) {
			let n = [];
			for (let r = 0; r < t; ++r) {
				let t = e(r);
				t !== null && n.push(t);
			}
			return n;
		}
		createObjList(e, t) {
			let n = [];
			for (let r = 0; r < t; ++r) {
				let t = e(r);
				t !== null && n.push(t.unpack());
			}
			return n;
		}
	};
})), 
// ../../node_modules/.pnpm/flatbuffers@25.9.23/node_modules/flatbuffers/mjs/builder.js
hu, gu = e((() => {
	mu(), au(), hu = class e {
		constructor(e) {
			this.minalign = 1, this.vtable = null, this.vtable_in_use = 0, this.isNested = !1, this.object_start = 0, this.vtables = [], this.vector_num_elems = 0, this.force_defaults = !1, this.string_maps = null, this.text_encoder = new TextEncoder();
			let t;
			t = e || 1024, this.bb = pu.allocate(t), this.space = t;
		}
		clear() {
			this.bb.clear(), this.space = this.bb.capacity(), this.minalign = 1, this.vtable = null, this.vtable_in_use = 0, this.isNested = !1, this.object_start = 0, this.vtables = [], this.vector_num_elems = 0, this.force_defaults = !1, this.string_maps = null;
		}
		forceDefaults(e) {
			this.force_defaults = e;
		}
		dataBuffer() {
			return this.bb;
		}
		asUint8Array() {
			return this.bb.bytes().subarray(this.bb.position(), this.bb.position() + this.offset());
		}
		prep(t, n) {
			t > this.minalign && (this.minalign = t);
			let r = ~(this.bb.capacity() - this.space + n) + 1 & t - 1;
			for (; this.space < r + t + n;) {
				let t = this.bb.capacity();
				this.bb = e.growByteBuffer(this.bb), this.space += this.bb.capacity() - t;
			}
			this.pad(r);
		}
		pad(e) {
			for (let t = 0; t < e; t++) this.bb.writeInt8(--this.space, 0);
		}
		writeInt8(e) {
			this.bb.writeInt8(--this.space, e);
		}
		writeInt16(e) {
			this.bb.writeInt16(this.space -= 2, e);
		}
		writeInt32(e) {
			this.bb.writeInt32(this.space -= 4, e);
		}
		writeInt64(e) {
			this.bb.writeInt64(this.space -= 8, e);
		}
		writeFloat32(e) {
			this.bb.writeFloat32(this.space -= 4, e);
		}
		writeFloat64(e) {
			this.bb.writeFloat64(this.space -= 8, e);
		}
		addInt8(e) {
			this.prep(1, 0), this.writeInt8(e);
		}
		addInt16(e) {
			this.prep(2, 0), this.writeInt16(e);
		}
		addInt32(e) {
			this.prep(4, 0), this.writeInt32(e);
		}
		addInt64(e) {
			this.prep(8, 0), this.writeInt64(e);
		}
		addFloat32(e) {
			this.prep(4, 0), this.writeFloat32(e);
		}
		addFloat64(e) {
			this.prep(8, 0), this.writeFloat64(e);
		}
		addFieldInt8(e, t, n) {
			(this.force_defaults || t != n) && (this.addInt8(t), this.slot(e));
		}
		addFieldInt16(e, t, n) {
			(this.force_defaults || t != n) && (this.addInt16(t), this.slot(e));
		}
		addFieldInt32(e, t, n) {
			(this.force_defaults || t != n) && (this.addInt32(t), this.slot(e));
		}
		addFieldInt64(e, t, n) {
			(this.force_defaults || t !== n) && (this.addInt64(t), this.slot(e));
		}
		addFieldFloat32(e, t, n) {
			(this.force_defaults || t != n) && (this.addFloat32(t), this.slot(e));
		}
		addFieldFloat64(e, t, n) {
			(this.force_defaults || t != n) && (this.addFloat64(t), this.slot(e));
		}
		addFieldOffset(e, t, n) {
			(this.force_defaults || t != n) && (this.addOffset(t), this.slot(e));
		}
		addFieldStruct(e, t, n) {
			t != n && (this.nested(t), this.slot(e));
		}
		nested(e) {
			if (e != this.offset()) throw TypeError("FlatBuffers: struct must be serialized inline.");
		}
		notNested() {
			if (this.isNested) throw TypeError("FlatBuffers: object serialization must not be nested.");
		}
		slot(e) {
			this.vtable !== null && (this.vtable[e] = this.offset());
		}
		offset() {
			return this.bb.capacity() - this.space;
		}
		static growByteBuffer(e) {
			let t = e.capacity();
			if (t & 0xc0000000) throw Error("FlatBuffers: cannot grow buffer beyond 2 gigabytes.");
			let n = t << 1, r = pu.allocate(n);
			return r.setPosition(n - t), r.bytes().set(e.bytes(), n - t), r;
		}
		addOffset(e) {
			this.prep(4, 0), this.writeInt32(this.offset() - e + 4);
		}
		startObject(e) {
			this.notNested(), this.vtable ??= [], this.vtable_in_use = e;
			for (let t = 0; t < e; t++) this.vtable[t] = 0;
			this.isNested = !0, this.object_start = this.offset();
		}
		endObject() {
			if (this.vtable == null || !this.isNested) throw Error("FlatBuffers: endObject called without startObject");
			this.addInt32(0);
			let e = this.offset(), t = this.vtable_in_use - 1;
			for (; t >= 0 && this.vtable[t] == 0; t--);
			let n = t + 1;
			for (; t >= 0; t--) this.addInt16(this.vtable[t] == 0 ? 0 : e - this.vtable[t]);
			this.addInt16(e - this.object_start);
			let r = (n + 2) * 2;
			this.addInt16(r);
			let i = 0, a = this.space;
			e: for (t = 0; t < this.vtables.length; t++) {
				let e = this.bb.capacity() - this.vtables[t];
				if (r == this.bb.readInt16(e)) {
					for (let t = 2; t < r; t += 2) if (this.bb.readInt16(a + t) != this.bb.readInt16(e + t)) continue e;
					i = this.vtables[t];
					break;
				}
			}
			return i ? (this.space = this.bb.capacity() - e, this.bb.writeInt32(this.space, i - e)) : (this.vtables.push(this.offset()), this.bb.writeInt32(this.bb.capacity() - e, this.offset() - e)), this.isNested = !1, e;
		}
		finish(e, t, n) {
			let r = n ? 4 : 0;
			if (t) {
				if (this.prep(this.minalign, 8 + r), t.length != 4) throw TypeError("FlatBuffers: file identifier must be length 4");
				for (let e = 3; e >= 0; e--) this.writeInt8(t.charCodeAt(e));
			}
			this.prep(this.minalign, 4 + r), this.addOffset(e), r && this.addInt32(this.bb.capacity() - this.space), this.bb.setPosition(this.space);
		}
		finishSizePrefixed(e, t) {
			this.finish(e, t, !0);
		}
		requiredField(e, t) {
			let n = this.bb.capacity() - e, r = n - this.bb.readInt32(n);
			if (!(t < this.bb.readInt16(r) && this.bb.readInt16(r + t) != 0)) throw TypeError("FlatBuffers: field " + t + " must be set");
		}
		startVector(e, t, n) {
			this.notNested(), this.vector_num_elems = t, this.prep(4, e * t), this.prep(n, e * t);
		}
		endVector() {
			return this.writeInt32(this.vector_num_elems), this.offset();
		}
		createSharedString(e) {
			if (!e) return 0;
			if (this.string_maps ||= /* @__PURE__ */ new Map(), this.string_maps.has(e)) return this.string_maps.get(e);
			let t = this.createString(e);
			return this.string_maps.set(e, t), t;
		}
		createString(e) {
			if (e == null) return 0;
			let t;
			return t = e instanceof Uint8Array ? e : this.text_encoder.encode(e), this.addInt8(0), this.startVector(1, t.length, 1), this.bb.setPosition(this.space -= t.length), this.bb.bytes().set(t, this.space), this.endVector();
		}
		createByteVector(e) {
			return e == null ? 0 : (this.startVector(1, e.length, 1), this.bb.setPosition(this.space -= e.length), this.bb.bytes().set(e, this.space), this.endVector());
		}
		createObjectOffset(e) {
			return e === null ? 0 : typeof e == "string" ? this.createString(e) : e.pack(this);
		}
		createObjectOffsetList(e) {
			let t = [];
			for (let n = 0; n < e.length; ++n) {
				let r = e[n];
				if (r !== null) t.push(this.createObjectOffset(r));
				else throw TypeError("FlatBuffers: Argument for createObjectOffsetList cannot contain null.");
			}
			return t;
		}
		createStructOffsetList(e, t) {
			return t(this, e.length), this.createObjectOffsetList(e.slice().reverse()), this.endVector();
		}
	};
})), 
// ../../node_modules/.pnpm/flatbuffers@25.9.23/node_modules/flatbuffers/mjs/flatbuffers.js
q = /* @__PURE__ */ n({
	Builder: () => hu,
	ByteBuffer: () => pu,
	Encoding: () => du,
	FILE_IDENTIFIER_LENGTH: () => 4,
	SIZEOF_INT: () => 4,
	SIZEOF_SHORT: () => 2,
	SIZE_PREFIX_LENGTH: () => 4,
	float32: () => su,
	float64: () => cu,
	int32: () => ou,
	isLittleEndian: () => lu
}), J = e((() => {
	au(), uu(), gu(), mu(), fu();
})), 
// ../../node_modules/.pnpm/base-x@5.0.1/node_modules/base-x/src/cjs/index.cjs
_u = /* @__PURE__ */ t(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.default = function(e) {
		if (e.length >= 255) throw TypeError("Alphabet too long");
		let t = /* @__PURE__ */ new Uint8Array(256);
		for (let e = 0; e < t.length; e++) t[e] = 255;
		for (let n = 0; n < e.length; n++) {
			let r = e.charAt(n), i = r.charCodeAt(0);
			if (t[i] !== 255) throw TypeError(r + " is ambiguous");
			t[i] = n;
		}
		let n = e.length, r = e.charAt(0), i = Math.log(n) / Math.log(256), a = Math.log(256) / Math.log(n);
		function o(e) {
			if (typeof e != "string") throw TypeError("Expected String");
			if (e.length === 0) return /* @__PURE__ */ new Uint8Array();
			let a = 0, o = 0, s = 0;
			for (; e[a] === r;) o++, a++;
			let c = (e.length - a) * i + 1 >>> 0, l = new Uint8Array(c);
			for (; a < e.length;) {
				let r = e.charCodeAt(a);
				if (r > 255) return;
				let i = t[r];
				if (i === 255) return;
				let o = 0;
				for (let e = c - 1; (i !== 0 || o < s) && e !== -1; e--, o++) i += n * l[e] >>> 0, l[e] = i % 256 >>> 0, i = i / 256 >>> 0;
				if (i !== 0) throw Error("Non-zero carry");
				s = o, a++;
			}
			let u = c - s;
			for (; u !== c && l[u] === 0;) u++;
			let d = new Uint8Array(o + (c - u)), f = o;
			for (; u !== c;) d[f++] = l[u++];
			return d;
		}
		return {
			encode: function(t) {
				if (t instanceof Uint8Array || (ArrayBuffer.isView(t) ? t = new Uint8Array(t.buffer, t.byteOffset, t.byteLength) : Array.isArray(t) && (t = Uint8Array.from(t))), !(t instanceof Uint8Array)) throw TypeError("Expected Uint8Array");
				if (t.length === 0) return "";
				let i = 0, o = 0, s = 0, c = t.length;
				for (; s !== c && t[s] === 0;) s++, i++;
				let l = (c - s) * a + 1 >>> 0, u = new Uint8Array(l);
				for (; s !== c;) {
					let e = t[s], r = 0;
					for (let t = l - 1; (e !== 0 || r < o) && t !== -1; t--, r++) e += 256 * u[t] >>> 0, u[t] = e % n >>> 0, e = e / n >>> 0;
					if (e !== 0) throw Error("Non-zero carry");
					o = r, s++;
				}
				let d = l - o;
				for (; d !== l && u[d] === 0;) d++;
				let f = r.repeat(i);
				for (; d < l; ++d) f += e.charAt(u[d]);
				return f;
			},
			decodeUnsafe: o,
			decode: function(e) {
				let t = o(e);
				if (t) return t;
				throw Error("Non-base" + n + " character");
			}
		};
	};
})), 
// ../../node_modules/.pnpm/bs58@6.0.0/node_modules/bs58/src/cjs/index.cjs
ed = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__importDefault || function(e) {
		return e && e.__esModule ? e : { default: e };
	};
	Object.defineProperty(e, "__esModule", { value: !0 }), e.default = (0, r(_u()).default)("123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz");
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/streaming.js
td = /* @__PURE__ */ t(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ReassemblyBuffer = e.StreamError = e.MAX_CONCURRENT_STREAMS = e.MAX_TOTAL_CHUNKS = e.CHUNK_THRESHOLD = e.CHUNK_SIZE = void 0, e.CHUNK_SIZE = 262144, e.CHUNK_THRESHOLD = 524288, e.MAX_TOTAL_CHUNKS = 256, e.MAX_CONCURRENT_STREAMS = 8;
	var t = class extends Error {
		constructor(e) {
			super(e), this.name = "StreamError";
		}
	};
	e.StreamError = t;
	var n = 6e4;
	e.ReassemblyBuffer = class {
		constructor() {
			this.streams = /* @__PURE__ */ new Map();
		}
		receiveChunk(n, r, i, a) {
			if (i === 0) throw new t("total_chunks is zero");
			if (i > e.MAX_TOTAL_CHUNKS) throw new t(`total_chunks ${i} exceeds maximum ${e.MAX_TOTAL_CHUNKS}`);
			if (r >= i) throw new t(`chunk index ${r} out of range for stream ${n} (total ${i})`);
			if (this.evictStale(), !this.streams.has(n) && this.streams.size >= e.MAX_CONCURRENT_STREAMS) throw new t(`too many concurrent streams (${this.streams.size}), maximum is ${e.MAX_CONCURRENT_STREAMS}`);
			let o = this.streams.get(n);
			if (o || (o = {
				chunks: Array(i).fill(null),
				total: i,
				received: 0,
				createdAt: Date.now()
			}, this.streams.set(n, o)), o.total !== i) throw new t(`total_chunks mismatch for stream ${n} (expected ${o.total}, got ${i})`);
			if (o.chunks[r] !== null) throw new t(`duplicate chunk index ${r} for stream ${n}`);
			if (o.chunks[r] = a, o.received += 1, o.received === o.total) {
				this.streams.delete(n);
				let e = 0;
				for (let t of o.chunks) e += t.length;
				let t = new Uint8Array(e), r = 0;
				for (let e of o.chunks) t.set(e, r), r += e.length;
				return t;
			}
			return null;
		}
		removeStream(e) {
			return this.streams.delete(e);
		}
		evictStale() {
			let e = Date.now();
			for (let [t, r] of this.streams) e - r.createdAt > n && this.streams.delete(t);
		}
	};
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common/contract-code.js
nd = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ContractCodeT = e.ContractCode = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsContractCode(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsContractCode(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		data(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		dataLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		dataArray() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		codeHash(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		codeHashLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		codeHashArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startContractCode(e) {
			e.startObject(2);
		}
		static addData(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createDataVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startDataVector(e, t) {
			e.startVector(1, t, 1);
		}
		static addCodeHash(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createCodeHashVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startCodeHashVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endContractCode(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), t;
		}
		static createContractCode(t, n, r) {
			return e.startContractCode(t), e.addData(t, n), e.addCodeHash(t, r), e.endContractCode(t);
		}
		unpack() {
			return new c(this.bb.createScalarList(this.data.bind(this), this.dataLength()), this.bb.createScalarList(this.codeHash.bind(this), this.codeHashLength()));
		}
		unpackTo(e) {
			e.data = this.bb.createScalarList(this.data.bind(this), this.dataLength()), e.codeHash = this.bb.createScalarList(this.codeHash.bind(this), this.codeHashLength());
		}
	};
	e.ContractCode = s;
	var c = class {
		constructor(e = [], t = []) {
			this.data = e, this.codeHash = t;
		}
		pack(e) {
			let t = s.createDataVector(e, this.data), n = s.createCodeHashVector(e, this.codeHash);
			return s.createContractCode(e, t, n);
		}
	};
	e.ContractCodeT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common/contract-instance-id.js
rd = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ContractInstanceIdT = e.ContractInstanceId = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsContractInstanceId(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsContractInstanceId(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		data(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		dataLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		dataArray() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startContractInstanceId(e) {
			e.startObject(1);
		}
		static addData(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createDataVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startDataVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endContractInstanceId(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createContractInstanceId(t, n) {
			return e.startContractInstanceId(t), e.addData(t, n), e.endContractInstanceId(t);
		}
		unpack() {
			return new c(this.bb.createScalarList(this.data.bind(this), this.dataLength()));
		}
		unpackTo(e) {
			e.data = this.bb.createScalarList(this.data.bind(this), this.dataLength());
		}
	};
	e.ContractInstanceId = s;
	var c = class {
		constructor(e = []) {
			this.data = e;
		}
		pack(e) {
			let t = s.createDataVector(e, this.data);
			return s.createContractInstanceId(e, t);
		}
	};
	e.ContractInstanceIdT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common/contract-key.js
id = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ContractKeyT = e.ContractKey = void 0;
	var o = a((J(), d(q))), s = rd(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsContractKey(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsContractKey(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		instance(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.ContractInstanceId()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		code(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		codeLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		codeArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startContractKey(e) {
			e.startObject(2);
		}
		static addInstance(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addCode(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createCodeVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startCodeVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endContractKey(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createContractKey(t, n, r) {
			return e.startContractKey(t), e.addInstance(t, n), e.addCode(t, r), e.endContractKey(t);
		}
		unpack() {
			return new l(this.instance() === null ? null : this.instance().unpack(), this.bb.createScalarList(this.code.bind(this), this.codeLength()));
		}
		unpackTo(e) {
			e.instance = this.instance() === null ? null : this.instance().unpack(), e.code = this.bb.createScalarList(this.code.bind(this), this.codeLength());
		}
	};
	e.ContractKey = c;
	var l = class {
		constructor(e = null, t = []) {
			this.instance = e, this.code = t;
		}
		pack(e) {
			let t = this.instance === null ? 0 : this.instance.pack(e), n = c.createCodeVector(e, this.code);
			return c.createContractKey(e, t, n);
		}
	};
	e.ContractKeyT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common/wasm-contract-v1.js
ad = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.WasmContractV1T = e.WasmContractV1 = void 0;
	var o = a((J(), d(q))), s = nd(), c = id(), l = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsWasmContractV1(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsWasmContractV1(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		data(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.ContractCode()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		parameters(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		parametersLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		parametersArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		key(e) {
			let t = this.bb.__offset(this.bb_pos, 8);
			return t ? (e || new c.ContractKey()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		static startWasmContractV1(e) {
			e.startObject(3);
		}
		static addData(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addParameters(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createParametersVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startParametersVector(e, t) {
			e.startVector(1, t, 1);
		}
		static addKey(e, t) {
			e.addFieldOffset(2, t, 0);
		}
		static endWasmContractV1(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), e.requiredField(t, 8), t;
		}
		unpack() {
			return new u(this.data() === null ? null : this.data().unpack(), this.bb.createScalarList(this.parameters.bind(this), this.parametersLength()), this.key() === null ? null : this.key().unpack());
		}
		unpackTo(e) {
			e.data = this.data() === null ? null : this.data().unpack(), e.parameters = this.bb.createScalarList(this.parameters.bind(this), this.parametersLength()), e.key = this.key() === null ? null : this.key().unpack();
		}
	};
	e.WasmContractV1 = l;
	var u = class {
		constructor(e = null, t = [], n = null) {
			this.data = e, this.parameters = t, this.key = n;
		}
		pack(e) {
			let t = this.data === null ? 0 : this.data.pack(e), n = l.createParametersVector(e, this.parameters), r = this.key === null ? 0 : this.key.pack(e);
			return l.startWasmContractV1(e), l.addData(e, t), l.addParameters(e, n), l.addKey(e, r), l.endWasmContractV1(e);
		}
	};
	e.WasmContractV1T = u;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common/contract-type.js
od = /* @__PURE__ */ t(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ContractType = void 0, e.unionToContractType = function(e, r) {
		switch (n[e]) {
			case "NONE": return null;
			case "WasmContractV1": return r(new t.WasmContractV1());
			default: return null;
		}
	}, e.unionListToContractType = function(e, r, i) {
		switch (n[e]) {
			case "NONE": return null;
			case "WasmContractV1": return r(i, new t.WasmContractV1());
			default: return null;
		}
	};
	var t = ad(), n;
	{
		let t = n || (e.ContractType = n = {});
		t[t.NONE = 0] = "NONE", t[t.WasmContractV1 = 1] = "WasmContractV1";
	}
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common/contract-container.js
sd = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ContractContainerT = e.ContractContainer = void 0;
	var o = a((J(), d(q))), s = od(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsContractContainer(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsContractContainer(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		contractType() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.readUint8(this.bb_pos + e) : s.ContractType.NONE;
		}
		contract(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.__union(e, this.bb_pos + t) : null;
		}
		static startContractContainer(e) {
			e.startObject(2);
		}
		static addContractType(e, t) {
			e.addFieldInt8(0, t, s.ContractType.NONE);
		}
		static addContract(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static endContractContainer(e) {
			let t = e.endObject();
			return e.requiredField(t, 6), t;
		}
		static createContractContainer(t, n, r) {
			return e.startContractContainer(t), e.addContractType(t, n), e.addContract(t, r), e.endContractContainer(t);
		}
		unpack() {
			return new l(this.contractType(), (() => {
				let e = (0, s.unionToContractType)(this.contractType(), this.contract.bind(this));
				return e === null ? null : e.unpack();
			})());
		}
		unpackTo(e) {
			e.contractType = this.contractType(), e.contract = (() => {
				let e = (0, s.unionToContractType)(this.contractType(), this.contract.bind(this));
				return e === null ? null : e.unpack();
			})();
		}
	};
	e.ContractContainer = c;
	var l = class {
		constructor(e = s.ContractType.NONE, t = null) {
			this.contractType = e, this.contract = t;
		}
		pack(e) {
			let t = e.createObjectOffset(this.contract);
			return c.createContractContainer(e, this.contractType, t);
		}
	};
	e.ContractContainerT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common/delta-update.js
cd = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.DeltaUpdateT = e.DeltaUpdate = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsDeltaUpdate(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsDeltaUpdate(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		delta(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		deltaLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		deltaArray() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startDeltaUpdate(e) {
			e.startObject(1);
		}
		static addDelta(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createDeltaVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startDeltaVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endDeltaUpdate(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createDeltaUpdate(t, n) {
			return e.startDeltaUpdate(t), e.addDelta(t, n), e.endDeltaUpdate(t);
		}
		unpack() {
			return new c(this.bb.createScalarList(this.delta.bind(this), this.deltaLength()));
		}
		unpackTo(e) {
			e.delta = this.bb.createScalarList(this.delta.bind(this), this.deltaLength());
		}
	};
	e.DeltaUpdate = s;
	var c = class {
		constructor(e = []) {
			this.delta = e;
		}
		pack(e) {
			let t = s.createDeltaVector(e, this.delta);
			return s.createDeltaUpdate(e, t);
		}
	};
	e.DeltaUpdateT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common/related-delta-update.js
ld = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.RelatedDeltaUpdateT = e.RelatedDeltaUpdate = void 0;
	var o = a((J(), d(q))), s = rd(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsRelatedDeltaUpdate(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsRelatedDeltaUpdate(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		relatedTo(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.ContractInstanceId()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		delta(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		deltaLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		deltaArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startRelatedDeltaUpdate(e) {
			e.startObject(2);
		}
		static addRelatedTo(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addDelta(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createDeltaVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startDeltaVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endRelatedDeltaUpdate(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), t;
		}
		static createRelatedDeltaUpdate(t, n, r) {
			return e.startRelatedDeltaUpdate(t), e.addRelatedTo(t, n), e.addDelta(t, r), e.endRelatedDeltaUpdate(t);
		}
		unpack() {
			return new l(this.relatedTo() === null ? null : this.relatedTo().unpack(), this.bb.createScalarList(this.delta.bind(this), this.deltaLength()));
		}
		unpackTo(e) {
			e.relatedTo = this.relatedTo() === null ? null : this.relatedTo().unpack(), e.delta = this.bb.createScalarList(this.delta.bind(this), this.deltaLength());
		}
	};
	e.RelatedDeltaUpdate = c;
	var l = class {
		constructor(e = null, t = []) {
			this.relatedTo = e, this.delta = t;
		}
		pack(e) {
			let t = this.relatedTo === null ? 0 : this.relatedTo.pack(e), n = c.createDeltaVector(e, this.delta);
			return c.createRelatedDeltaUpdate(e, t, n);
		}
	};
	e.RelatedDeltaUpdateT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common/related-state-and-delta-update.js
ud = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.RelatedStateAndDeltaUpdateT = e.RelatedStateAndDeltaUpdate = void 0;
	var o = a((J(), d(q))), s = rd(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsRelatedStateAndDeltaUpdate(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsRelatedStateAndDeltaUpdate(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		relatedTo(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.ContractInstanceId()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		state(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		stateLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		stateArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		delta(e) {
			let t = this.bb.__offset(this.bb_pos, 8);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		deltaLength() {
			let e = this.bb.__offset(this.bb_pos, 8);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		deltaArray() {
			let e = this.bb.__offset(this.bb_pos, 8);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startRelatedStateAndDeltaUpdate(e) {
			e.startObject(3);
		}
		static addRelatedTo(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addState(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createStateVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startStateVector(e, t) {
			e.startVector(1, t, 1);
		}
		static addDelta(e, t) {
			e.addFieldOffset(2, t, 0);
		}
		static createDeltaVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startDeltaVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endRelatedStateAndDeltaUpdate(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), e.requiredField(t, 8), t;
		}
		static createRelatedStateAndDeltaUpdate(t, n, r, i) {
			return e.startRelatedStateAndDeltaUpdate(t), e.addRelatedTo(t, n), e.addState(t, r), e.addDelta(t, i), e.endRelatedStateAndDeltaUpdate(t);
		}
		unpack() {
			return new l(this.relatedTo() === null ? null : this.relatedTo().unpack(), this.bb.createScalarList(this.state.bind(this), this.stateLength()), this.bb.createScalarList(this.delta.bind(this), this.deltaLength()));
		}
		unpackTo(e) {
			e.relatedTo = this.relatedTo() === null ? null : this.relatedTo().unpack(), e.state = this.bb.createScalarList(this.state.bind(this), this.stateLength()), e.delta = this.bb.createScalarList(this.delta.bind(this), this.deltaLength());
		}
	};
	e.RelatedStateAndDeltaUpdate = c;
	var l = class {
		constructor(e = null, t = [], n = []) {
			this.relatedTo = e, this.state = t, this.delta = n;
		}
		pack(e) {
			let t = this.relatedTo === null ? 0 : this.relatedTo.pack(e), n = c.createStateVector(e, this.state), r = c.createDeltaVector(e, this.delta);
			return c.createRelatedStateAndDeltaUpdate(e, t, n, r);
		}
	};
	e.RelatedStateAndDeltaUpdateT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common/related-state-update.js
dd = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.RelatedStateUpdateT = e.RelatedStateUpdate = void 0;
	var o = a((J(), d(q))), s = rd(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsRelatedStateUpdate(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsRelatedStateUpdate(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		relatedTo(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.ContractInstanceId()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		state(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		stateLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		stateArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startRelatedStateUpdate(e) {
			e.startObject(2);
		}
		static addRelatedTo(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addState(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createStateVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startStateVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endRelatedStateUpdate(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), t;
		}
		static createRelatedStateUpdate(t, n, r) {
			return e.startRelatedStateUpdate(t), e.addRelatedTo(t, n), e.addState(t, r), e.endRelatedStateUpdate(t);
		}
		unpack() {
			return new l(this.relatedTo() === null ? null : this.relatedTo().unpack(), this.bb.createScalarList(this.state.bind(this), this.stateLength()));
		}
		unpackTo(e) {
			e.relatedTo = this.relatedTo() === null ? null : this.relatedTo().unpack(), e.state = this.bb.createScalarList(this.state.bind(this), this.stateLength());
		}
	};
	e.RelatedStateUpdate = c;
	var l = class {
		constructor(e = null, t = []) {
			this.relatedTo = e, this.state = t;
		}
		pack(e) {
			let t = this.relatedTo === null ? 0 : this.relatedTo.pack(e), n = c.createStateVector(e, this.state);
			return c.createRelatedStateUpdate(e, t, n);
		}
	};
	e.RelatedStateUpdateT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common/state-and-delta-update.js
fd = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.StateAndDeltaUpdateT = e.StateAndDeltaUpdate = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsStateAndDeltaUpdate(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsStateAndDeltaUpdate(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		state(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		stateLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		stateArray() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		delta(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		deltaLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		deltaArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startStateAndDeltaUpdate(e) {
			e.startObject(2);
		}
		static addState(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createStateVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startStateVector(e, t) {
			e.startVector(1, t, 1);
		}
		static addDelta(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createDeltaVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startDeltaVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endStateAndDeltaUpdate(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), t;
		}
		static createStateAndDeltaUpdate(t, n, r) {
			return e.startStateAndDeltaUpdate(t), e.addState(t, n), e.addDelta(t, r), e.endStateAndDeltaUpdate(t);
		}
		unpack() {
			return new c(this.bb.createScalarList(this.state.bind(this), this.stateLength()), this.bb.createScalarList(this.delta.bind(this), this.deltaLength()));
		}
		unpackTo(e) {
			e.state = this.bb.createScalarList(this.state.bind(this), this.stateLength()), e.delta = this.bb.createScalarList(this.delta.bind(this), this.deltaLength());
		}
	};
	e.StateAndDeltaUpdate = s;
	var c = class {
		constructor(e = [], t = []) {
			this.state = e, this.delta = t;
		}
		pack(e) {
			let t = s.createStateVector(e, this.state), n = s.createDeltaVector(e, this.delta);
			return s.createStateAndDeltaUpdate(e, t, n);
		}
	};
	e.StateAndDeltaUpdateT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common/state-update.js
pd = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.StateUpdateT = e.StateUpdate = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsStateUpdate(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsStateUpdate(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		state(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		stateLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		stateArray() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startStateUpdate(e) {
			e.startObject(1);
		}
		static addState(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createStateVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startStateVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endStateUpdate(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createStateUpdate(t, n) {
			return e.startStateUpdate(t), e.addState(t, n), e.endStateUpdate(t);
		}
		unpack() {
			return new c(this.bb.createScalarList(this.state.bind(this), this.stateLength()));
		}
		unpackTo(e) {
			e.state = this.bb.createScalarList(this.state.bind(this), this.stateLength());
		}
	};
	e.StateUpdate = s;
	var c = class {
		constructor(e = []) {
			this.state = e;
		}
		pack(e) {
			let t = s.createStateVector(e, this.state);
			return s.createStateUpdate(e, t);
		}
	};
	e.StateUpdateT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/delegate-key.js
md = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.DelegateKeyT = e.DelegateKey = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsDelegateKey(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsDelegateKey(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		key(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		keyLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		keyArray() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		codeHash(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		codeHashLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		codeHashArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startDelegateKey(e) {
			e.startObject(2);
		}
		static addKey(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createKeyVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startKeyVector(e, t) {
			e.startVector(1, t, 1);
		}
		static addCodeHash(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createCodeHashVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startCodeHashVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endDelegateKey(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), t;
		}
		static createDelegateKey(t, n, r) {
			return e.startDelegateKey(t), e.addKey(t, n), e.addCodeHash(t, r), e.endDelegateKey(t);
		}
		unpack() {
			return new c(this.bb.createScalarList(this.key.bind(this), this.keyLength()), this.bb.createScalarList(this.codeHash.bind(this), this.codeHashLength()));
		}
		unpackTo(e) {
			e.key = this.bb.createScalarList(this.key.bind(this), this.keyLength()), e.codeHash = this.bb.createScalarList(this.codeHash.bind(this), this.codeHashLength());
		}
	};
	e.DelegateKey = s;
	var c = class {
		constructor(e = [], t = []) {
			this.key = e, this.codeHash = t;
		}
		pack(e) {
			let t = s.createKeyVector(e, this.key), n = s.createCodeHashVector(e, this.codeHash);
			return s.createDelegateKey(e, t, n);
		}
	};
	e.DelegateKeyT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/client-response.js
hd = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ClientResponseT = e.ClientResponse = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsClientResponse(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsClientResponse(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		data(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		dataLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		dataArray() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startClientResponse(e) {
			e.startObject(1);
		}
		static addData(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createDataVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startDataVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endClientResponse(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createClientResponse(t, n) {
			return e.startClientResponse(t), e.addData(t, n), e.endClientResponse(t);
		}
		unpack() {
			return new c(this.bb.createScalarList(this.data.bind(this), this.dataLength()));
		}
		unpackTo(e) {
			e.data = this.bb.createScalarList(this.data.bind(this), this.dataLength());
		}
	};
	e.ClientResponse = s;
	var c = class {
		constructor(e = []) {
			this.data = e;
		}
		pack(e) {
			let t = s.createDataVector(e, this.data);
			return s.createClientResponse(e, t);
		}
	};
	e.ClientResponseT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/user-input-response.js
gd = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.UserInputResponseT = e.UserInputResponse = void 0;
	var o = a((J(), d(q))), s = hd(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsUserInputResponse(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsUserInputResponse(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		requestId() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.readUint32(this.bb_pos + e) : 0;
		}
		response(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? (e || new s.ClientResponse()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		delegateContext(e) {
			let t = this.bb.__offset(this.bb_pos, 8);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		delegateContextLength() {
			let e = this.bb.__offset(this.bb_pos, 8);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		delegateContextArray() {
			let e = this.bb.__offset(this.bb_pos, 8);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startUserInputResponse(e) {
			e.startObject(3);
		}
		static addRequestId(e, t) {
			e.addFieldInt32(0, t, 0);
		}
		static addResponse(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static addDelegateContext(e, t) {
			e.addFieldOffset(2, t, 0);
		}
		static createDelegateContextVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startDelegateContextVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endUserInputResponse(e) {
			let t = e.endObject();
			return e.requiredField(t, 6), e.requiredField(t, 8), t;
		}
		unpack() {
			return new l(this.requestId(), this.response() === null ? null : this.response().unpack(), this.bb.createScalarList(this.delegateContext.bind(this), this.delegateContextLength()));
		}
		unpackTo(e) {
			e.requestId = this.requestId(), e.response = this.response() === null ? null : this.response().unpack(), e.delegateContext = this.bb.createScalarList(this.delegateContext.bind(this), this.delegateContextLength());
		}
	};
	e.UserInputResponse = c;
	var l = class {
		constructor(e = 0, t = null, n = []) {
			this.requestId = e, this.response = t, this.delegateContext = n;
		}
		pack(e) {
			let t = this.response === null ? 0 : this.response.pack(e), n = c.createDelegateContextVector(e, this.delegateContext);
			return c.startUserInputResponse(e), c.addRequestId(e, this.requestId), c.addResponse(e, t), c.addDelegateContext(e, n), c.endUserInputResponse(e);
		}
	};
	e.UserInputResponseT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common/application-message.js
_d = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ApplicationMessageT = e.ApplicationMessage = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsApplicationMessage(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsApplicationMessage(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		payload(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		payloadLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		payloadArray() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		context(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		contextLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		contextArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		processed() {
			let e = this.bb.__offset(this.bb_pos, 8);
			return e ? !!this.bb.readInt8(this.bb_pos + e) : !1;
		}
		static startApplicationMessage(e) {
			e.startObject(3);
		}
		static addPayload(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createPayloadVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startPayloadVector(e, t) {
			e.startVector(1, t, 1);
		}
		static addContext(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createContextVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startContextVector(e, t) {
			e.startVector(1, t, 1);
		}
		static addProcessed(e, t) {
			e.addFieldInt8(2, +t, 0);
		}
		static endApplicationMessage(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), t;
		}
		static createApplicationMessage(t, n, r, i) {
			return e.startApplicationMessage(t), e.addPayload(t, n), e.addContext(t, r), e.addProcessed(t, i), e.endApplicationMessage(t);
		}
		unpack() {
			return new c(this.bb.createScalarList(this.payload.bind(this), this.payloadLength()), this.bb.createScalarList(this.context.bind(this), this.contextLength()), this.processed());
		}
		unpackTo(e) {
			e.payload = this.bb.createScalarList(this.payload.bind(this), this.payloadLength()), e.context = this.bb.createScalarList(this.context.bind(this), this.contextLength()), e.processed = this.processed();
		}
	};
	e.ApplicationMessage = s;
	var c = class {
		constructor(e = [], t = [], n = !1) {
			this.payload = e, this.context = t, this.processed = n;
		}
		pack(e) {
			let t = s.createPayloadVector(e, this.payload), n = s.createContextVector(e, this.context);
			return s.createApplicationMessage(e, t, n, this.processed);
		}
	};
	e.ApplicationMessageT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/inbound-delegate-msg-type.js
ef = /* @__PURE__ */ t(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.InboundDelegateMsgType = void 0, e.unionToInboundDelegateMsgType = function(e, i) {
		switch (r[e]) {
			case "NONE": return null;
			case "common_ApplicationMessage": return i(new n.ApplicationMessage());
			case "UserInputResponse": return i(new t.UserInputResponse());
			default: return null;
		}
	}, e.unionListToInboundDelegateMsgType = function(e, i, a) {
		switch (r[e]) {
			case "NONE": return null;
			case "common_ApplicationMessage": return i(a, new n.ApplicationMessage());
			case "UserInputResponse": return i(a, new t.UserInputResponse());
			default: return null;
		}
	};
	var t = gd(), n = _d(), r;
	{
		let t = r || (e.InboundDelegateMsgType = r = {});
		t[t.NONE = 0] = "NONE", t[t.common_ApplicationMessage = 1] = "common_ApplicationMessage", t[t.UserInputResponse = 2] = "UserInputResponse";
	}
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/inbound-delegate-msg.js
tf = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.InboundDelegateMsgT = e.InboundDelegateMsg = void 0;
	var o = a((J(), d(q))), s = ef(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsInboundDelegateMsg(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsInboundDelegateMsg(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		inboundType() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.readUint8(this.bb_pos + e) : s.InboundDelegateMsgType.NONE;
		}
		inbound(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.__union(e, this.bb_pos + t) : null;
		}
		static startInboundDelegateMsg(e) {
			e.startObject(2);
		}
		static addInboundType(e, t) {
			e.addFieldInt8(0, t, s.InboundDelegateMsgType.NONE);
		}
		static addInbound(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static endInboundDelegateMsg(e) {
			let t = e.endObject();
			return e.requiredField(t, 6), t;
		}
		static createInboundDelegateMsg(t, n, r) {
			return e.startInboundDelegateMsg(t), e.addInboundType(t, n), e.addInbound(t, r), e.endInboundDelegateMsg(t);
		}
		unpack() {
			return new l(this.inboundType(), (() => {
				let e = (0, s.unionToInboundDelegateMsgType)(this.inboundType(), this.inbound.bind(this));
				return e === null ? null : e.unpack();
			})());
		}
		unpackTo(e) {
			e.inboundType = this.inboundType(), e.inbound = (() => {
				let e = (0, s.unionToInboundDelegateMsgType)(this.inboundType(), this.inbound.bind(this));
				return e === null ? null : e.unpack();
			})();
		}
	};
	e.InboundDelegateMsg = c;
	var l = class {
		constructor(e = s.InboundDelegateMsgType.NONE, t = null) {
			this.inboundType = e, this.inbound = t;
		}
		pack(e) {
			let t = e.createObjectOffset(this.inbound);
			return c.createInboundDelegateMsg(e, this.inboundType, t);
		}
	};
	e.InboundDelegateMsgT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/application-messages.js
nf = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ApplicationMessagesT = e.ApplicationMessages = void 0;
	var o = a((J(), d(q))), s = md(), c = tf(), l = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsApplicationMessages(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsApplicationMessages(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		key(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.DelegateKey()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		params(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		paramsLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		paramsArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		inbound(e, t) {
			let n = this.bb.__offset(this.bb_pos, 8);
			return n ? (t || new c.InboundDelegateMsg()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + n) + e * 4), this.bb) : null;
		}
		inboundLength() {
			let e = this.bb.__offset(this.bb_pos, 8);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		static startApplicationMessages(e) {
			e.startObject(3);
		}
		static addKey(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addParams(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createParamsVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startParamsVector(e, t) {
			e.startVector(1, t, 1);
		}
		static addInbound(e, t) {
			e.addFieldOffset(2, t, 0);
		}
		static createInboundVector(e, t) {
			e.startVector(4, t.length, 4);
			for (let n = t.length - 1; n >= 0; n--) e.addOffset(t[n]);
			return e.endVector();
		}
		static startInboundVector(e, t) {
			e.startVector(4, t, 4);
		}
		static endApplicationMessages(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), e.requiredField(t, 8), t;
		}
		static createApplicationMessages(t, n, r, i) {
			return e.startApplicationMessages(t), e.addKey(t, n), e.addParams(t, r), e.addInbound(t, i), e.endApplicationMessages(t);
		}
		unpack() {
			return new u(this.key() === null ? null : this.key().unpack(), this.bb.createScalarList(this.params.bind(this), this.paramsLength()), this.bb.createObjList(this.inbound.bind(this), this.inboundLength()));
		}
		unpackTo(e) {
			e.key = this.key() === null ? null : this.key().unpack(), e.params = this.bb.createScalarList(this.params.bind(this), this.paramsLength()), e.inbound = this.bb.createObjList(this.inbound.bind(this), this.inboundLength());
		}
	};
	e.ApplicationMessages = l;
	var u = class {
		constructor(e = null, t = [], n = []) {
			this.key = e, this.params = t, this.inbound = n;
		}
		pack(e) {
			let t = this.key === null ? 0 : this.key.pack(e), n = l.createParamsVector(e, this.params), r = l.createInboundVector(e, e.createObjectOffsetList(this.inbound));
			return l.createApplicationMessages(e, t, n, r);
		}
	};
	e.ApplicationMessagesT = u;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/authenticate.js
rf = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.AuthenticateT = e.Authenticate = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsAuthenticate(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsAuthenticate(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		token(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.__string(this.bb_pos + t, e) : null;
		}
		static startAuthenticate(e) {
			e.startObject(1);
		}
		static addToken(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static endAuthenticate(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createAuthenticate(t, n) {
			return e.startAuthenticate(t), e.addToken(t, n), e.endAuthenticate(t);
		}
		unpack() {
			return new c(this.token());
		}
		unpackTo(e) {
			e.token = this.token();
		}
	};
	e.Authenticate = s;
	var c = class {
		constructor(e = null) {
			this.token = e;
		}
		pack(e) {
			let t = this.token === null ? 0 : e.createString(this.token);
			return s.createAuthenticate(e, t);
		}
	};
	e.AuthenticateT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/get.js
af = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.GetT = e.Get = void 0;
	var o = a((J(), d(q))), s = id(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsGet(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsGet(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		key(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.ContractKey()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		fetchContract() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? !!this.bb.readInt8(this.bb_pos + e) : !1;
		}
		subscribe() {
			let e = this.bb.__offset(this.bb_pos, 8);
			return e ? !!this.bb.readInt8(this.bb_pos + e) : !1;
		}
		blockingSubscribe() {
			let e = this.bb.__offset(this.bb_pos, 10);
			return e ? !!this.bb.readInt8(this.bb_pos + e) : !1;
		}
		static startGet(e) {
			e.startObject(4);
		}
		static addKey(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addFetchContract(e, t) {
			e.addFieldInt8(1, +t, 0);
		}
		static addSubscribe(e, t) {
			e.addFieldInt8(2, +t, 0);
		}
		static addBlockingSubscribe(e, t) {
			e.addFieldInt8(3, +t, 0);
		}
		static endGet(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createGet(t, n, r, i, a) {
			return e.startGet(t), e.addKey(t, n), e.addFetchContract(t, r), e.addSubscribe(t, i), e.addBlockingSubscribe(t, a), e.endGet(t);
		}
		unpack() {
			return new l(this.key() === null ? null : this.key().unpack(), this.fetchContract(), this.subscribe(), this.blockingSubscribe());
		}
		unpackTo(e) {
			e.key = this.key() === null ? null : this.key().unpack(), e.fetchContract = this.fetchContract(), e.subscribe = this.subscribe(), e.blockingSubscribe = this.blockingSubscribe();
		}
	};
	e.Get = c;
	var l = class {
		constructor(e = null, t = !1, n = !1, r = !1) {
			this.key = e, this.fetchContract = t, this.subscribe = n, this.blockingSubscribe = r;
		}
		pack(e) {
			let t = this.key === null ? 0 : this.key.pack(e);
			return c.createGet(e, t, this.fetchContract, this.subscribe, this.blockingSubscribe);
		}
	};
	e.GetT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/related-contract.js
of = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.RelatedContractT = e.RelatedContract = void 0;
	var o = a((J(), d(q))), s = rd(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsRelatedContract(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsRelatedContract(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		instanceId(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.ContractInstanceId()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		state(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		stateLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		stateArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startRelatedContract(e) {
			e.startObject(2);
		}
		static addInstanceId(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addState(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createStateVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startStateVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endRelatedContract(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), t;
		}
		static createRelatedContract(t, n, r) {
			return e.startRelatedContract(t), e.addInstanceId(t, n), e.addState(t, r), e.endRelatedContract(t);
		}
		unpack() {
			return new l(this.instanceId() === null ? null : this.instanceId().unpack(), this.bb.createScalarList(this.state.bind(this), this.stateLength()));
		}
		unpackTo(e) {
			e.instanceId = this.instanceId() === null ? null : this.instanceId().unpack(), e.state = this.bb.createScalarList(this.state.bind(this), this.stateLength());
		}
	};
	e.RelatedContract = c;
	var l = class {
		constructor(e = null, t = []) {
			this.instanceId = e, this.state = t;
		}
		pack(e) {
			let t = this.instanceId === null ? 0 : this.instanceId.pack(e), n = c.createStateVector(e, this.state);
			return c.createRelatedContract(e, t, n);
		}
	};
	e.RelatedContractT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/related-contracts.js
sf = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.RelatedContractsT = e.RelatedContracts = void 0;
	var o = a((J(), d(q))), s = of(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsRelatedContracts(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsRelatedContracts(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		contracts(e, t) {
			let n = this.bb.__offset(this.bb_pos, 4);
			return n ? (t || new s.RelatedContract()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + n) + e * 4), this.bb) : null;
		}
		contractsLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		static startRelatedContracts(e) {
			e.startObject(1);
		}
		static addContracts(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createContractsVector(e, t) {
			e.startVector(4, t.length, 4);
			for (let n = t.length - 1; n >= 0; n--) e.addOffset(t[n]);
			return e.endVector();
		}
		static startContractsVector(e, t) {
			e.startVector(4, t, 4);
		}
		static endRelatedContracts(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createRelatedContracts(t, n) {
			return e.startRelatedContracts(t), e.addContracts(t, n), e.endRelatedContracts(t);
		}
		unpack() {
			return new l(this.bb.createObjList(this.contracts.bind(this), this.contractsLength()));
		}
		unpackTo(e) {
			e.contracts = this.bb.createObjList(this.contracts.bind(this), this.contractsLength());
		}
	};
	e.RelatedContracts = c;
	var l = class {
		constructor(e = []) {
			this.contracts = e;
		}
		pack(e) {
			let t = c.createContractsVector(e, e.createObjectOffsetList(this.contracts));
			return c.createRelatedContracts(e, t);
		}
	};
	e.RelatedContractsT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/put.js
cf = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.PutT = e.Put = void 0;
	var o = a((J(), d(q))), s = sf(), c = sd(), l = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsPut(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsPut(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		container(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new c.ContractContainer()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		wrappedState(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		wrappedStateLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		wrappedStateArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		relatedContracts(e) {
			let t = this.bb.__offset(this.bb_pos, 8);
			return t ? (e || new s.RelatedContracts()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		subscribe() {
			let e = this.bb.__offset(this.bb_pos, 10);
			return e ? !!this.bb.readInt8(this.bb_pos + e) : !1;
		}
		blockingSubscribe() {
			let e = this.bb.__offset(this.bb_pos, 12);
			return e ? !!this.bb.readInt8(this.bb_pos + e) : !1;
		}
		static startPut(e) {
			e.startObject(5);
		}
		static addContainer(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addWrappedState(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createWrappedStateVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startWrappedStateVector(e, t) {
			e.startVector(1, t, 1);
		}
		static addRelatedContracts(e, t) {
			e.addFieldOffset(2, t, 0);
		}
		static addSubscribe(e, t) {
			e.addFieldInt8(3, +t, 0);
		}
		static addBlockingSubscribe(e, t) {
			e.addFieldInt8(4, +t, 0);
		}
		static endPut(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), e.requiredField(t, 8), t;
		}
		unpack() {
			return new u(this.container() === null ? null : this.container().unpack(), this.bb.createScalarList(this.wrappedState.bind(this), this.wrappedStateLength()), this.relatedContracts() === null ? null : this.relatedContracts().unpack(), this.subscribe(), this.blockingSubscribe());
		}
		unpackTo(e) {
			e.container = this.container() === null ? null : this.container().unpack(), e.wrappedState = this.bb.createScalarList(this.wrappedState.bind(this), this.wrappedStateLength()), e.relatedContracts = this.relatedContracts() === null ? null : this.relatedContracts().unpack(), e.subscribe = this.subscribe(), e.blockingSubscribe = this.blockingSubscribe();
		}
	};
	e.Put = l;
	var u = class {
		constructor(e = null, t = [], n = null, r = !1, i = !1) {
			this.container = e, this.wrappedState = t, this.relatedContracts = n, this.subscribe = r, this.blockingSubscribe = i;
		}
		pack(e) {
			let t = this.container === null ? 0 : this.container.pack(e), n = l.createWrappedStateVector(e, this.wrappedState), r = this.relatedContracts === null ? 0 : this.relatedContracts.pack(e);
			return l.startPut(e), l.addContainer(e, t), l.addWrappedState(e, n), l.addRelatedContracts(e, r), l.addSubscribe(e, this.subscribe), l.addBlockingSubscribe(e, this.blockingSubscribe), l.endPut(e);
		}
	};
	e.PutT = u;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/subscribe.js
lf = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.SubscribeT = e.Subscribe = void 0;
	var o = a((J(), d(q))), s = id(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsSubscribe(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsSubscribe(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		key(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.ContractKey()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		summary(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		summaryLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		summaryArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startSubscribe(e) {
			e.startObject(2);
		}
		static addKey(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addSummary(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createSummaryVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startSummaryVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endSubscribe(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createSubscribe(t, n, r) {
			return e.startSubscribe(t), e.addKey(t, n), e.addSummary(t, r), e.endSubscribe(t);
		}
		unpack() {
			return new l(this.key() === null ? null : this.key().unpack(), this.bb.createScalarList(this.summary.bind(this), this.summaryLength()));
		}
		unpackTo(e) {
			e.key = this.key() === null ? null : this.key().unpack(), e.summary = this.bb.createScalarList(this.summary.bind(this), this.summaryLength());
		}
	};
	e.Subscribe = c;
	var l = class {
		constructor(e = null, t = []) {
			this.key = e, this.summary = t;
		}
		pack(e) {
			let t = this.key === null ? 0 : this.key.pack(e), n = c.createSummaryVector(e, this.summary);
			return c.createSubscribe(e, t, n);
		}
	};
	e.SubscribeT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common/update-data-type.js
uf = /* @__PURE__ */ t(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.UpdateDataType = void 0, e.unionToUpdateDataType = function(e, c) {
		switch (s[e]) {
			case "NONE": return null;
			case "StateUpdate": return c(new o.StateUpdate());
			case "DeltaUpdate": return c(new t.DeltaUpdate());
			case "StateAndDeltaUpdate": return c(new a.StateAndDeltaUpdate());
			case "RelatedStateUpdate": return c(new i.RelatedStateUpdate());
			case "RelatedDeltaUpdate": return c(new n.RelatedDeltaUpdate());
			case "RelatedStateAndDeltaUpdate": return c(new r.RelatedStateAndDeltaUpdate());
			default: return null;
		}
	}, e.unionListToUpdateDataType = function(e, c, l) {
		switch (s[e]) {
			case "NONE": return null;
			case "StateUpdate": return c(l, new o.StateUpdate());
			case "DeltaUpdate": return c(l, new t.DeltaUpdate());
			case "StateAndDeltaUpdate": return c(l, new a.StateAndDeltaUpdate());
			case "RelatedStateUpdate": return c(l, new i.RelatedStateUpdate());
			case "RelatedDeltaUpdate": return c(l, new n.RelatedDeltaUpdate());
			case "RelatedStateAndDeltaUpdate": return c(l, new r.RelatedStateAndDeltaUpdate());
			default: return null;
		}
	};
	var t = cd(), n = ld(), r = ud(), i = dd(), a = fd(), o = pd(), s;
	{
		let t = s || (e.UpdateDataType = s = {});
		t[t.NONE = 0] = "NONE", t[t.StateUpdate = 1] = "StateUpdate", t[t.DeltaUpdate = 2] = "DeltaUpdate", t[t.StateAndDeltaUpdate = 3] = "StateAndDeltaUpdate", t[t.RelatedStateUpdate = 4] = "RelatedStateUpdate", t[t.RelatedDeltaUpdate = 5] = "RelatedDeltaUpdate", t[t.RelatedStateAndDeltaUpdate = 6] = "RelatedStateAndDeltaUpdate";
	}
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common/update-data.js
df = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.UpdateDataT = e.UpdateData = void 0;
	var o = a((J(), d(q))), s = uf(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsUpdateData(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsUpdateData(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		updateDataType() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.readUint8(this.bb_pos + e) : s.UpdateDataType.NONE;
		}
		updateData(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.__union(e, this.bb_pos + t) : null;
		}
		static startUpdateData(e) {
			e.startObject(2);
		}
		static addUpdateDataType(e, t) {
			e.addFieldInt8(0, t, s.UpdateDataType.NONE);
		}
		static addUpdateData(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static endUpdateData(e) {
			let t = e.endObject();
			return e.requiredField(t, 6), t;
		}
		static createUpdateData(t, n, r) {
			return e.startUpdateData(t), e.addUpdateDataType(t, n), e.addUpdateData(t, r), e.endUpdateData(t);
		}
		unpack() {
			return new l(this.updateDataType(), (() => {
				let e = (0, s.unionToUpdateDataType)(this.updateDataType(), this.updateData.bind(this));
				return e === null ? null : e.unpack();
			})());
		}
		unpackTo(e) {
			e.updateDataType = this.updateDataType(), e.updateData = (() => {
				let e = (0, s.unionToUpdateDataType)(this.updateDataType(), this.updateData.bind(this));
				return e === null ? null : e.unpack();
			})();
		}
	};
	e.UpdateData = c;
	var l = class {
		constructor(e = s.UpdateDataType.NONE, t = null) {
			this.updateDataType = e, this.updateData = t;
		}
		pack(e) {
			let t = e.createObjectOffset(this.updateData);
			return c.createUpdateData(e, this.updateDataType, t);
		}
	};
	e.UpdateDataT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/update.js
ff = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.UpdateT = e.Update = void 0;
	var o = a((J(), d(q))), s = id(), c = df(), l = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsUpdate(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsUpdate(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		key(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.ContractKey()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		data(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? (e || new c.UpdateData()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		static startUpdate(e) {
			e.startObject(2);
		}
		static addKey(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addData(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static endUpdate(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), t;
		}
		unpack() {
			return new u(this.key() === null ? null : this.key().unpack(), this.data() === null ? null : this.data().unpack());
		}
		unpackTo(e) {
			e.key = this.key() === null ? null : this.key().unpack(), e.data = this.data() === null ? null : this.data().unpack();
		}
	};
	e.Update = l;
	var u = class {
		constructor(e = null, t = null) {
			this.key = e, this.data = t;
		}
		pack(e) {
			let t = this.key === null ? 0 : this.key.pack(e), n = this.data === null ? 0 : this.data.pack(e);
			return l.startUpdate(e), l.addKey(e, t), l.addData(e, n), l.endUpdate(e);
		}
	};
	e.UpdateT = u;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/contract-request-type.js
pf = /* @__PURE__ */ t(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ContractRequestType = void 0, e.unionToContractRequestType = function(e, o) {
		switch (a[e]) {
			case "NONE": return null;
			case "Put": return o(new n.Put());
			case "Update": return o(new i.Update());
			case "Get": return o(new t.Get());
			case "Subscribe": return o(new r.Subscribe());
			default: return null;
		}
	}, e.unionListToContractRequestType = function(e, o, s) {
		switch (a[e]) {
			case "NONE": return null;
			case "Put": return o(s, new n.Put());
			case "Update": return o(s, new i.Update());
			case "Get": return o(s, new t.Get());
			case "Subscribe": return o(s, new r.Subscribe());
			default: return null;
		}
	};
	var t = af(), n = cf(), r = lf(), i = ff(), a;
	{
		let t = a || (e.ContractRequestType = a = {});
		t[t.NONE = 0] = "NONE", t[t.Put = 1] = "Put", t[t.Update = 2] = "Update", t[t.Get = 3] = "Get", t[t.Subscribe = 4] = "Subscribe";
	}
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/contract-request.js
mf = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ContractRequestT = e.ContractRequest = void 0;
	var o = a((J(), d(q))), s = pf(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsContractRequest(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsContractRequest(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		contractRequestType() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.readUint8(this.bb_pos + e) : s.ContractRequestType.NONE;
		}
		contractRequest(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.__union(e, this.bb_pos + t) : null;
		}
		static startContractRequest(e) {
			e.startObject(2);
		}
		static addContractRequestType(e, t) {
			e.addFieldInt8(0, t, s.ContractRequestType.NONE);
		}
		static addContractRequest(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static endContractRequest(e) {
			let t = e.endObject();
			return e.requiredField(t, 6), t;
		}
		static createContractRequest(t, n, r) {
			return e.startContractRequest(t), e.addContractRequestType(t, n), e.addContractRequest(t, r), e.endContractRequest(t);
		}
		unpack() {
			return new l(this.contractRequestType(), (() => {
				let e = (0, s.unionToContractRequestType)(this.contractRequestType(), this.contractRequest.bind(this));
				return e === null ? null : e.unpack();
			})());
		}
		unpackTo(e) {
			e.contractRequestType = this.contractRequestType(), e.contractRequest = (() => {
				let e = (0, s.unionToContractRequestType)(this.contractRequestType(), this.contractRequest.bind(this));
				return e === null ? null : e.unpack();
			})();
		}
	};
	e.ContractRequest = c;
	var l = class {
		constructor(e = s.ContractRequestType.NONE, t = null) {
			this.contractRequestType = e, this.contractRequest = t;
		}
		pack(e) {
			let t = e.createObjectOffset(this.contractRequest);
			return c.createContractRequest(e, this.contractRequestType, t);
		}
	};
	e.ContractRequestT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/delegate-code.js
hf = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.DelegateCodeT = e.DelegateCode = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsDelegateCode(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsDelegateCode(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		data(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		dataLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		dataArray() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		codeHash(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		codeHashLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		codeHashArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startDelegateCode(e) {
			e.startObject(2);
		}
		static addData(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createDataVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startDataVector(e, t) {
			e.startVector(1, t, 1);
		}
		static addCodeHash(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createCodeHashVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startCodeHashVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endDelegateCode(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), t;
		}
		static createDelegateCode(t, n, r) {
			return e.startDelegateCode(t), e.addData(t, n), e.addCodeHash(t, r), e.endDelegateCode(t);
		}
		unpack() {
			return new c(this.bb.createScalarList(this.data.bind(this), this.dataLength()), this.bb.createScalarList(this.codeHash.bind(this), this.codeHashLength()));
		}
		unpackTo(e) {
			e.data = this.bb.createScalarList(this.data.bind(this), this.dataLength()), e.codeHash = this.bb.createScalarList(this.codeHash.bind(this), this.codeHashLength());
		}
	};
	e.DelegateCode = s;
	var c = class {
		constructor(e = [], t = []) {
			this.data = e, this.codeHash = t;
		}
		pack(e) {
			let t = s.createDataVector(e, this.data), n = s.createCodeHashVector(e, this.codeHash);
			return s.createDelegateCode(e, t, n);
		}
	};
	e.DelegateCodeT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/wasm-delegate-v1.js
gf = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.WasmDelegateV1T = e.WasmDelegateV1 = void 0;
	var o = a((J(), d(q))), s = hf(), c = md(), l = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsWasmDelegateV1(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsWasmDelegateV1(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		parameters(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		parametersLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		parametersArray() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		data(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? (e || new s.DelegateCode()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		key(e) {
			let t = this.bb.__offset(this.bb_pos, 8);
			return t ? (e || new c.DelegateKey()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		static startWasmDelegateV1(e) {
			e.startObject(3);
		}
		static addParameters(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createParametersVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startParametersVector(e, t) {
			e.startVector(1, t, 1);
		}
		static addData(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static addKey(e, t) {
			e.addFieldOffset(2, t, 0);
		}
		static endWasmDelegateV1(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), e.requiredField(t, 8), t;
		}
		unpack() {
			return new u(this.bb.createScalarList(this.parameters.bind(this), this.parametersLength()), this.data() === null ? null : this.data().unpack(), this.key() === null ? null : this.key().unpack());
		}
		unpackTo(e) {
			e.parameters = this.bb.createScalarList(this.parameters.bind(this), this.parametersLength()), e.data = this.data() === null ? null : this.data().unpack(), e.key = this.key() === null ? null : this.key().unpack();
		}
	};
	e.WasmDelegateV1 = l;
	var u = class {
		constructor(e = [], t = null, n = null) {
			this.parameters = e, this.data = t, this.key = n;
		}
		pack(e) {
			let t = l.createParametersVector(e, this.parameters), n = this.data === null ? 0 : this.data.pack(e), r = this.key === null ? 0 : this.key.pack(e);
			return l.startWasmDelegateV1(e), l.addParameters(e, t), l.addData(e, n), l.addKey(e, r), l.endWasmDelegateV1(e);
		}
	};
	e.WasmDelegateV1T = u;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/delegate-type.js
_f = /* @__PURE__ */ t(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.DelegateType = void 0, e.unionToDelegateType = function(e, r) {
		switch (n[e]) {
			case "NONE": return null;
			case "WasmDelegateV1": return r(new t.WasmDelegateV1());
			default: return null;
		}
	}, e.unionListToDelegateType = function(e, r, i) {
		switch (n[e]) {
			case "NONE": return null;
			case "WasmDelegateV1": return r(i, new t.WasmDelegateV1());
			default: return null;
		}
	};
	var t = gf(), n;
	{
		let t = n || (e.DelegateType = n = {});
		t[t.NONE = 0] = "NONE", t[t.WasmDelegateV1 = 1] = "WasmDelegateV1";
	}
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/delegate-container.js
ep = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.DelegateContainerT = e.DelegateContainer = void 0;
	var o = a((J(), d(q))), s = _f(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsDelegateContainer(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsDelegateContainer(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		delegateType() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.readUint8(this.bb_pos + e) : s.DelegateType.NONE;
		}
		delegate(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.__union(e, this.bb_pos + t) : null;
		}
		static startDelegateContainer(e) {
			e.startObject(2);
		}
		static addDelegateType(e, t) {
			e.addFieldInt8(0, t, s.DelegateType.NONE);
		}
		static addDelegate(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static endDelegateContainer(e) {
			let t = e.endObject();
			return e.requiredField(t, 6), t;
		}
		static createDelegateContainer(t, n, r) {
			return e.startDelegateContainer(t), e.addDelegateType(t, n), e.addDelegate(t, r), e.endDelegateContainer(t);
		}
		unpack() {
			return new l(this.delegateType(), (() => {
				let e = (0, s.unionToDelegateType)(this.delegateType(), this.delegate.bind(this));
				return e === null ? null : e.unpack();
			})());
		}
		unpackTo(e) {
			e.delegateType = this.delegateType(), e.delegate = (() => {
				let e = (0, s.unionToDelegateType)(this.delegateType(), this.delegate.bind(this));
				return e === null ? null : e.unpack();
			})();
		}
	};
	e.DelegateContainer = c;
	var l = class {
		constructor(e = s.DelegateType.NONE, t = null) {
			this.delegateType = e, this.delegate = t;
		}
		pack(e) {
			let t = e.createObjectOffset(this.delegate);
			return c.createDelegateContainer(e, this.delegateType, t);
		}
	};
	e.DelegateContainerT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/register-delegate.js
tp = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.RegisterDelegateT = e.RegisterDelegate = void 0;
	var o = a((J(), d(q))), s = ep(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsRegisterDelegate(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsRegisterDelegate(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		delegate(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.DelegateContainer()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		cipher(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		cipherLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		cipherArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		nonce(e) {
			let t = this.bb.__offset(this.bb_pos, 8);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		nonceLength() {
			let e = this.bb.__offset(this.bb_pos, 8);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		nonceArray() {
			let e = this.bb.__offset(this.bb_pos, 8);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startRegisterDelegate(e) {
			e.startObject(3);
		}
		static addDelegate(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addCipher(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createCipherVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startCipherVector(e, t) {
			e.startVector(1, t, 1);
		}
		static addNonce(e, t) {
			e.addFieldOffset(2, t, 0);
		}
		static createNonceVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startNonceVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endRegisterDelegate(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), e.requiredField(t, 8), t;
		}
		static createRegisterDelegate(t, n, r, i) {
			return e.startRegisterDelegate(t), e.addDelegate(t, n), e.addCipher(t, r), e.addNonce(t, i), e.endRegisterDelegate(t);
		}
		unpack() {
			return new l(this.delegate() === null ? null : this.delegate().unpack(), this.bb.createScalarList(this.cipher.bind(this), this.cipherLength()), this.bb.createScalarList(this.nonce.bind(this), this.nonceLength()));
		}
		unpackTo(e) {
			e.delegate = this.delegate() === null ? null : this.delegate().unpack(), e.cipher = this.bb.createScalarList(this.cipher.bind(this), this.cipherLength()), e.nonce = this.bb.createScalarList(this.nonce.bind(this), this.nonceLength());
		}
	};
	e.RegisterDelegate = c;
	var l = class {
		constructor(e = null, t = [], n = []) {
			this.delegate = e, this.cipher = t, this.nonce = n;
		}
		pack(e) {
			let t = this.delegate === null ? 0 : this.delegate.pack(e), n = c.createCipherVector(e, this.cipher), r = c.createNonceVector(e, this.nonce);
			return c.createRegisterDelegate(e, t, n, r);
		}
	};
	e.RegisterDelegateT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/unregister-delegate.js
np = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.UnregisterDelegateT = e.UnregisterDelegate = void 0;
	var o = a((J(), d(q))), s = md(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsUnregisterDelegate(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsUnregisterDelegate(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		key(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.DelegateKey()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		static startUnregisterDelegate(e) {
			e.startObject(1);
		}
		static addKey(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static endUnregisterDelegate(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createUnregisterDelegate(t, n) {
			return e.startUnregisterDelegate(t), e.addKey(t, n), e.endUnregisterDelegate(t);
		}
		unpack() {
			return new l(this.key() === null ? null : this.key().unpack());
		}
		unpackTo(e) {
			e.key = this.key() === null ? null : this.key().unpack();
		}
	};
	e.UnregisterDelegate = c;
	var l = class {
		constructor(e = null) {
			this.key = e;
		}
		pack(e) {
			let t = this.key === null ? 0 : this.key.pack(e);
			return c.createUnregisterDelegate(e, t);
		}
	};
	e.UnregisterDelegateT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/delegate-request-type.js
rp = /* @__PURE__ */ t(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.DelegateRequestType = void 0, e.unionToDelegateRequestType = function(e, a) {
		switch (i[e]) {
			case "NONE": return null;
			case "ApplicationMessages": return a(new t.ApplicationMessages());
			case "RegisterDelegate": return a(new n.RegisterDelegate());
			case "UnregisterDelegate": return a(new r.UnregisterDelegate());
			default: return null;
		}
	}, e.unionListToDelegateRequestType = function(e, a, o) {
		switch (i[e]) {
			case "NONE": return null;
			case "ApplicationMessages": return a(o, new t.ApplicationMessages());
			case "RegisterDelegate": return a(o, new n.RegisterDelegate());
			case "UnregisterDelegate": return a(o, new r.UnregisterDelegate());
			default: return null;
		}
	};
	var t = nf(), n = tp(), r = np(), i;
	{
		let t = i || (e.DelegateRequestType = i = {});
		t[t.NONE = 0] = "NONE", t[t.ApplicationMessages = 1] = "ApplicationMessages", t[t.RegisterDelegate = 2] = "RegisterDelegate", t[t.UnregisterDelegate = 3] = "UnregisterDelegate";
	}
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/delegate-request.js
ip = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.DelegateRequestT = e.DelegateRequest = void 0;
	var o = a((J(), d(q))), s = rp(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsDelegateRequest(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsDelegateRequest(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		delegateRequestType() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.readUint8(this.bb_pos + e) : s.DelegateRequestType.NONE;
		}
		delegateRequest(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.__union(e, this.bb_pos + t) : null;
		}
		static startDelegateRequest(e) {
			e.startObject(2);
		}
		static addDelegateRequestType(e, t) {
			e.addFieldInt8(0, t, s.DelegateRequestType.NONE);
		}
		static addDelegateRequest(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static endDelegateRequest(e) {
			let t = e.endObject();
			return e.requiredField(t, 6), t;
		}
		static createDelegateRequest(t, n, r) {
			return e.startDelegateRequest(t), e.addDelegateRequestType(t, n), e.addDelegateRequest(t, r), e.endDelegateRequest(t);
		}
		unpack() {
			return new l(this.delegateRequestType(), (() => {
				let e = (0, s.unionToDelegateRequestType)(this.delegateRequestType(), this.delegateRequest.bind(this));
				return e === null ? null : e.unpack();
			})());
		}
		unpackTo(e) {
			e.delegateRequestType = this.delegateRequestType(), e.delegateRequest = (() => {
				let e = (0, s.unionToDelegateRequestType)(this.delegateRequestType(), this.delegateRequest.bind(this));
				return e === null ? null : e.unpack();
			})();
		}
	};
	e.DelegateRequest = c;
	var l = class {
		constructor(e = s.DelegateRequestType.NONE, t = null) {
			this.delegateRequestType = e, this.delegateRequest = t;
		}
		pack(e) {
			let t = e.createObjectOffset(this.delegateRequest);
			return c.createDelegateRequest(e, this.delegateRequestType, t);
		}
	};
	e.DelegateRequestT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/disconnect.js
ap = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.DisconnectT = e.Disconnect = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsDisconnect(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsDisconnect(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		cause(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.__string(this.bb_pos + t, e) : null;
		}
		static startDisconnect(e) {
			e.startObject(1);
		}
		static addCause(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static endDisconnect(e) {
			return e.endObject();
		}
		static createDisconnect(t, n) {
			return e.startDisconnect(t), e.addCause(t, n), e.endDisconnect(t);
		}
		unpack() {
			return new c(this.cause());
		}
		unpackTo(e) {
			e.cause = this.cause();
		}
	};
	e.Disconnect = s;
	var c = class {
		constructor(e = null) {
			this.cause = e;
		}
		pack(e) {
			let t = this.cause === null ? 0 : e.createString(this.cause);
			return s.createDisconnect(e, t);
		}
	};
	e.DisconnectT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/stream-chunk.js
op = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.StreamChunkT = e.StreamChunk = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsStreamChunk(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsStreamChunk(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		streamId() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.readUint32(this.bb_pos + e) : 0;
		}
		index() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.readUint32(this.bb_pos + e) : 0;
		}
		total() {
			let e = this.bb.__offset(this.bb_pos, 8);
			return e ? this.bb.readUint32(this.bb_pos + e) : 0;
		}
		data(e) {
			let t = this.bb.__offset(this.bb_pos, 10);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		dataLength() {
			let e = this.bb.__offset(this.bb_pos, 10);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		dataArray() {
			let e = this.bb.__offset(this.bb_pos, 10);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startStreamChunk(e) {
			e.startObject(4);
		}
		static addStreamId(e, t) {
			e.addFieldInt32(0, t, 0);
		}
		static addIndex(e, t) {
			e.addFieldInt32(1, t, 0);
		}
		static addTotal(e, t) {
			e.addFieldInt32(2, t, 0);
		}
		static addData(e, t) {
			e.addFieldOffset(3, t, 0);
		}
		static createDataVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startDataVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endStreamChunk(e) {
			let t = e.endObject();
			return e.requiredField(t, 10), t;
		}
		static createStreamChunk(t, n, r, i, a) {
			return e.startStreamChunk(t), e.addStreamId(t, n), e.addIndex(t, r), e.addTotal(t, i), e.addData(t, a), e.endStreamChunk(t);
		}
		unpack() {
			return new c(this.streamId(), this.index(), this.total(), this.bb.createScalarList(this.data.bind(this), this.dataLength()));
		}
		unpackTo(e) {
			e.streamId = this.streamId(), e.index = this.index(), e.total = this.total(), e.data = this.bb.createScalarList(this.data.bind(this), this.dataLength());
		}
	};
	e.StreamChunk = s;
	var c = class {
		constructor(e = 0, t = 0, n = 0, r = []) {
			this.streamId = e, this.index = t, this.total = n, this.data = r;
		}
		pack(e) {
			let t = s.createDataVector(e, this.data);
			return s.createStreamChunk(e, this.streamId, this.index, this.total, t);
		}
	};
	e.StreamChunkT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/client-request-type.js
sp = /* @__PURE__ */ t(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ClientRequestType = void 0, e.unionToClientRequestType = function(e, s) {
		switch (o[e]) {
			case "NONE": return null;
			case "ContractRequest": return s(new n.ContractRequest());
			case "DelegateRequest": return s(new r.DelegateRequest());
			case "Disconnect": return s(new i.Disconnect());
			case "Authenticate": return s(new t.Authenticate());
			case "StreamChunk": return s(new a.StreamChunk());
			default: return null;
		}
	}, e.unionListToClientRequestType = function(e, s, c) {
		switch (o[e]) {
			case "NONE": return null;
			case "ContractRequest": return s(c, new n.ContractRequest());
			case "DelegateRequest": return s(c, new r.DelegateRequest());
			case "Disconnect": return s(c, new i.Disconnect());
			case "Authenticate": return s(c, new t.Authenticate());
			case "StreamChunk": return s(c, new a.StreamChunk());
			default: return null;
		}
	};
	var t = rf(), n = mf(), r = ip(), i = ap(), a = op(), o;
	{
		let t = o || (e.ClientRequestType = o = {});
		t[t.NONE = 0] = "NONE", t[t.ContractRequest = 1] = "ContractRequest", t[t.DelegateRequest = 2] = "DelegateRequest", t[t.Disconnect = 3] = "Disconnect", t[t.Authenticate = 4] = "Authenticate", t[t.StreamChunk = 5] = "StreamChunk";
	}
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/client-request.js
cp = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ClientRequestT = e.ClientRequest = void 0;
	var o = a((J(), d(q))), s = sp(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsClientRequest(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsClientRequest(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		clientRequestType() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.readUint8(this.bb_pos + e) : s.ClientRequestType.NONE;
		}
		clientRequest(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.__union(e, this.bb_pos + t) : null;
		}
		static startClientRequest(e) {
			e.startObject(2);
		}
		static addClientRequestType(e, t) {
			e.addFieldInt8(0, t, s.ClientRequestType.NONE);
		}
		static addClientRequest(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static endClientRequest(e) {
			let t = e.endObject();
			return e.requiredField(t, 6), t;
		}
		static finishClientRequestBuffer(e, t) {
			e.finish(t);
		}
		static finishSizePrefixedClientRequestBuffer(e, t) {
			e.finish(t, void 0, !0);
		}
		static createClientRequest(t, n, r) {
			return e.startClientRequest(t), e.addClientRequestType(t, n), e.addClientRequest(t, r), e.endClientRequest(t);
		}
		unpack() {
			return new l(this.clientRequestType(), (() => {
				let e = (0, s.unionToClientRequestType)(this.clientRequestType(), this.clientRequest.bind(this));
				return e === null ? null : e.unpack();
			})());
		}
		unpackTo(e) {
			e.clientRequestType = this.clientRequestType(), e.clientRequest = (() => {
				let e = (0, s.unionToClientRequestType)(this.clientRequestType(), this.clientRequest.bind(this));
				return e === null ? null : e.unpack();
			})();
		}
	};
	e.ClientRequest = c;
	var l = class {
		constructor(e = s.ClientRequestType.NONE, t = null) {
			this.clientRequestType = e, this.clientRequest = t;
		}
		pack(e) {
			let t = e.createObjectOffset(this.clientRequest);
			return c.createClientRequest(e, this.clientRequestType, t);
		}
	};
	e.ClientRequestT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request/delegate-context.js
lp = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.DelegateContextT = e.DelegateContext = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsDelegateContext(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsDelegateContext(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		data(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		dataLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		dataArray() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startDelegateContext(e) {
			e.startObject(1);
		}
		static addData(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createDataVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startDataVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endDelegateContext(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createDelegateContext(t, n) {
			return e.startDelegateContext(t), e.addData(t, n), e.endDelegateContext(t);
		}
		unpack() {
			return new c(this.bb.createScalarList(this.data.bind(this), this.dataLength()));
		}
		unpackTo(e) {
			e.data = this.bb.createScalarList(this.data.bind(this), this.dataLength());
		}
	};
	e.DelegateContext = s;
	var c = class {
		constructor(e = []) {
			this.data = e;
		}
		pack(e) {
			let t = s.createDataVector(e, this.data);
			return s.createDelegateContext(e, t);
		}
	};
	e.DelegateContextT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/client-request.js
up = /* @__PURE__ */ t(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.WasmDelegateV1 = e.UserInputResponseT = e.UserInputResponse = e.UpdateT = e.Update = e.UnregisterDelegateT = e.UnregisterDelegate = e.SubscribeT = e.Subscribe = e.StreamChunkT = e.StreamChunk = e.RelatedContractsT = e.RelatedContracts = e.RelatedContractT = e.RelatedContract = e.RegisterDelegateT = e.RegisterDelegate = e.PutT = e.Put = e.InboundDelegateMsgType = e.InboundDelegateMsgT = e.InboundDelegateMsg = e.GetT = e.Get = e.DisconnectT = e.Disconnect = e.DelegateType = e.DelegateRequestType = e.DelegateRequestT = e.DelegateRequest = e.DelegateKeyT = e.DelegateKey = e.DelegateContextT = e.DelegateContext = e.DelegateContainerT = e.DelegateContainer = e.DelegateCodeT = e.DelegateCode = e.ContractRequestType = e.ContractRequestT = e.ContractRequest = e.ClientResponseT = e.ClientResponse = e.ClientRequestType = e.ClientRequestT = e.ClientRequest = e.AuthenticateT = e.Authenticate = e.ApplicationMessagesT = e.ApplicationMessages = void 0, e.WasmDelegateV1T = void 0;
	var t = nf();
	Object.defineProperty(e, "ApplicationMessages", {
		enumerable: !0,
		get: function() {
			return t.ApplicationMessages;
		}
	}), Object.defineProperty(e, "ApplicationMessagesT", {
		enumerable: !0,
		get: function() {
			return t.ApplicationMessagesT;
		}
	});
	var n = rf();
	Object.defineProperty(e, "Authenticate", {
		enumerable: !0,
		get: function() {
			return n.Authenticate;
		}
	}), Object.defineProperty(e, "AuthenticateT", {
		enumerable: !0,
		get: function() {
			return n.AuthenticateT;
		}
	});
	var r = cp();
	Object.defineProperty(e, "ClientRequest", {
		enumerable: !0,
		get: function() {
			return r.ClientRequest;
		}
	}), Object.defineProperty(e, "ClientRequestT", {
		enumerable: !0,
		get: function() {
			return r.ClientRequestT;
		}
	});
	var i = sp();
	Object.defineProperty(e, "ClientRequestType", {
		enumerable: !0,
		get: function() {
			return i.ClientRequestType;
		}
	});
	var a = hd();
	Object.defineProperty(e, "ClientResponse", {
		enumerable: !0,
		get: function() {
			return a.ClientResponse;
		}
	}), Object.defineProperty(e, "ClientResponseT", {
		enumerable: !0,
		get: function() {
			return a.ClientResponseT;
		}
	});
	var o = mf();
	Object.defineProperty(e, "ContractRequest", {
		enumerable: !0,
		get: function() {
			return o.ContractRequest;
		}
	}), Object.defineProperty(e, "ContractRequestT", {
		enumerable: !0,
		get: function() {
			return o.ContractRequestT;
		}
	});
	var s = pf();
	Object.defineProperty(e, "ContractRequestType", {
		enumerable: !0,
		get: function() {
			return s.ContractRequestType;
		}
	});
	var c = hf();
	Object.defineProperty(e, "DelegateCode", {
		enumerable: !0,
		get: function() {
			return c.DelegateCode;
		}
	}), Object.defineProperty(e, "DelegateCodeT", {
		enumerable: !0,
		get: function() {
			return c.DelegateCodeT;
		}
	});
	var l = ep();
	Object.defineProperty(e, "DelegateContainer", {
		enumerable: !0,
		get: function() {
			return l.DelegateContainer;
		}
	}), Object.defineProperty(e, "DelegateContainerT", {
		enumerable: !0,
		get: function() {
			return l.DelegateContainerT;
		}
	});
	var u = lp();
	Object.defineProperty(e, "DelegateContext", {
		enumerable: !0,
		get: function() {
			return u.DelegateContext;
		}
	}), Object.defineProperty(e, "DelegateContextT", {
		enumerable: !0,
		get: function() {
			return u.DelegateContextT;
		}
	});
	var d = md();
	Object.defineProperty(e, "DelegateKey", {
		enumerable: !0,
		get: function() {
			return d.DelegateKey;
		}
	}), Object.defineProperty(e, "DelegateKeyT", {
		enumerable: !0,
		get: function() {
			return d.DelegateKeyT;
		}
	});
	var f = ip();
	Object.defineProperty(e, "DelegateRequest", {
		enumerable: !0,
		get: function() {
			return f.DelegateRequest;
		}
	}), Object.defineProperty(e, "DelegateRequestT", {
		enumerable: !0,
		get: function() {
			return f.DelegateRequestT;
		}
	});
	var p = rp();
	Object.defineProperty(e, "DelegateRequestType", {
		enumerable: !0,
		get: function() {
			return p.DelegateRequestType;
		}
	});
	var m = _f();
	Object.defineProperty(e, "DelegateType", {
		enumerable: !0,
		get: function() {
			return m.DelegateType;
		}
	});
	var h = ap();
	Object.defineProperty(e, "Disconnect", {
		enumerable: !0,
		get: function() {
			return h.Disconnect;
		}
	}), Object.defineProperty(e, "DisconnectT", {
		enumerable: !0,
		get: function() {
			return h.DisconnectT;
		}
	});
	var g = af();
	Object.defineProperty(e, "Get", {
		enumerable: !0,
		get: function() {
			return g.Get;
		}
	}), Object.defineProperty(e, "GetT", {
		enumerable: !0,
		get: function() {
			return g.GetT;
		}
	});
	var _ = tf();
	Object.defineProperty(e, "InboundDelegateMsg", {
		enumerable: !0,
		get: function() {
			return _.InboundDelegateMsg;
		}
	}), Object.defineProperty(e, "InboundDelegateMsgT", {
		enumerable: !0,
		get: function() {
			return _.InboundDelegateMsgT;
		}
	});
	var v = ef();
	Object.defineProperty(e, "InboundDelegateMsgType", {
		enumerable: !0,
		get: function() {
			return v.InboundDelegateMsgType;
		}
	});
	var y = cf();
	Object.defineProperty(e, "Put", {
		enumerable: !0,
		get: function() {
			return y.Put;
		}
	}), Object.defineProperty(e, "PutT", {
		enumerable: !0,
		get: function() {
			return y.PutT;
		}
	});
	var b = tp();
	Object.defineProperty(e, "RegisterDelegate", {
		enumerable: !0,
		get: function() {
			return b.RegisterDelegate;
		}
	}), Object.defineProperty(e, "RegisterDelegateT", {
		enumerable: !0,
		get: function() {
			return b.RegisterDelegateT;
		}
	});
	var x = of();
	Object.defineProperty(e, "RelatedContract", {
		enumerable: !0,
		get: function() {
			return x.RelatedContract;
		}
	}), Object.defineProperty(e, "RelatedContractT", {
		enumerable: !0,
		get: function() {
			return x.RelatedContractT;
		}
	});
	var S = sf();
	Object.defineProperty(e, "RelatedContracts", {
		enumerable: !0,
		get: function() {
			return S.RelatedContracts;
		}
	}), Object.defineProperty(e, "RelatedContractsT", {
		enumerable: !0,
		get: function() {
			return S.RelatedContractsT;
		}
	});
	var C = op();
	Object.defineProperty(e, "StreamChunk", {
		enumerable: !0,
		get: function() {
			return C.StreamChunk;
		}
	}), Object.defineProperty(e, "StreamChunkT", {
		enumerable: !0,
		get: function() {
			return C.StreamChunkT;
		}
	});
	var w = lf();
	Object.defineProperty(e, "Subscribe", {
		enumerable: !0,
		get: function() {
			return w.Subscribe;
		}
	}), Object.defineProperty(e, "SubscribeT", {
		enumerable: !0,
		get: function() {
			return w.SubscribeT;
		}
	});
	var T = np();
	Object.defineProperty(e, "UnregisterDelegate", {
		enumerable: !0,
		get: function() {
			return T.UnregisterDelegate;
		}
	}), Object.defineProperty(e, "UnregisterDelegateT", {
		enumerable: !0,
		get: function() {
			return T.UnregisterDelegateT;
		}
	});
	var ee = ff();
	Object.defineProperty(e, "Update", {
		enumerable: !0,
		get: function() {
			return ee.Update;
		}
	}), Object.defineProperty(e, "UpdateT", {
		enumerable: !0,
		get: function() {
			return ee.UpdateT;
		}
	});
	var te = gd();
	Object.defineProperty(e, "UserInputResponse", {
		enumerable: !0,
		get: function() {
			return te.UserInputResponse;
		}
	}), Object.defineProperty(e, "UserInputResponseT", {
		enumerable: !0,
		get: function() {
			return te.UserInputResponseT;
		}
	});
	var E = gf();
	Object.defineProperty(e, "WasmDelegateV1", {
		enumerable: !0,
		get: function() {
			return E.WasmDelegateV1;
		}
	}), Object.defineProperty(e, "WasmDelegateV1T", {
		enumerable: !0,
		get: function() {
			return E.WasmDelegateV1T;
		}
	});
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/put-response.js
dp = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.PutResponseT = e.PutResponse = void 0;
	var o = a((J(), d(q))), s = id(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsPutResponse(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsPutResponse(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		key(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.ContractKey()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		static startPutResponse(e) {
			e.startObject(1);
		}
		static addKey(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static endPutResponse(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createPutResponse(t, n) {
			return e.startPutResponse(t), e.addKey(t, n), e.endPutResponse(t);
		}
		unpack() {
			return new l(this.key() === null ? null : this.key().unpack());
		}
		unpackTo(e) {
			e.key = this.key() === null ? null : this.key().unpack();
		}
	};
	e.PutResponse = c;
	var l = class {
		constructor(e = null) {
			this.key = e;
		}
		pack(e) {
			let t = this.key === null ? 0 : this.key.pack(e);
			return c.createPutResponse(e, t);
		}
	};
	e.PutResponseT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/get-response.js
fp = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.GetResponseT = e.GetResponse = void 0;
	var o = a((J(), d(q))), s = sd(), c = id(), l = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsGetResponse(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsGetResponse(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		key(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new c.ContractKey()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		contract(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? (e || new s.ContractContainer()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		state(e) {
			let t = this.bb.__offset(this.bb_pos, 8);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		stateLength() {
			let e = this.bb.__offset(this.bb_pos, 8);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		stateArray() {
			let e = this.bb.__offset(this.bb_pos, 8);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startGetResponse(e) {
			e.startObject(3);
		}
		static addKey(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addContract(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static addState(e, t) {
			e.addFieldOffset(2, t, 0);
		}
		static createStateVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startStateVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endGetResponse(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 8), t;
		}
		unpack() {
			return new u(this.key() === null ? null : this.key().unpack(), this.contract() === null ? null : this.contract().unpack(), this.bb.createScalarList(this.state.bind(this), this.stateLength()));
		}
		unpackTo(e) {
			e.key = this.key() === null ? null : this.key().unpack(), e.contract = this.contract() === null ? null : this.contract().unpack(), e.state = this.bb.createScalarList(this.state.bind(this), this.stateLength());
		}
	};
	e.GetResponse = l;
	var u = class {
		constructor(e = null, t = null, n = []) {
			this.key = e, this.contract = t, this.state = n;
		}
		pack(e) {
			let t = this.key === null ? 0 : this.key.pack(e), n = this.contract === null ? 0 : this.contract.pack(e), r = l.createStateVector(e, this.state);
			return l.startGetResponse(e), l.addKey(e, t), l.addContract(e, n), l.addState(e, r), l.endGetResponse(e);
		}
	};
	e.GetResponseT = u;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/update-response.js
pp = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.UpdateResponseT = e.UpdateResponse = void 0;
	var o = a((J(), d(q))), s = id(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsUpdateResponse(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsUpdateResponse(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		key(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.ContractKey()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		summary(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		summaryLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		summaryArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startUpdateResponse(e) {
			e.startObject(2);
		}
		static addKey(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addSummary(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createSummaryVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startSummaryVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endUpdateResponse(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), t;
		}
		static createUpdateResponse(t, n, r) {
			return e.startUpdateResponse(t), e.addKey(t, n), e.addSummary(t, r), e.endUpdateResponse(t);
		}
		unpack() {
			return new l(this.key() === null ? null : this.key().unpack(), this.bb.createScalarList(this.summary.bind(this), this.summaryLength()));
		}
		unpackTo(e) {
			e.key = this.key() === null ? null : this.key().unpack(), e.summary = this.bb.createScalarList(this.summary.bind(this), this.summaryLength());
		}
	};
	e.UpdateResponse = c;
	var l = class {
		constructor(e = null, t = []) {
			this.key = e, this.summary = t;
		}
		pack(e) {
			let t = this.key === null ? 0 : this.key.pack(e), n = c.createSummaryVector(e, this.summary);
			return c.createUpdateResponse(e, t, n);
		}
	};
	e.UpdateResponseT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/update-notification.js
mp = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.UpdateNotificationT = e.UpdateNotification = void 0;
	var o = a((J(), d(q))), s = id(), c = df(), l = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsUpdateNotification(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsUpdateNotification(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		key(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.ContractKey()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		update(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? (e || new c.UpdateData()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		static startUpdateNotification(e) {
			e.startObject(2);
		}
		static addKey(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addUpdate(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static endUpdateNotification(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), t;
		}
		unpack() {
			return new u(this.key() === null ? null : this.key().unpack(), this.update() === null ? null : this.update().unpack());
		}
		unpackTo(e) {
			e.key = this.key() === null ? null : this.key().unpack(), e.update = this.update() === null ? null : this.update().unpack();
		}
	};
	e.UpdateNotification = l;
	var u = class {
		constructor(e = null, t = null) {
			this.key = e, this.update = t;
		}
		pack(e) {
			let t = this.key === null ? 0 : this.key.pack(e), n = this.update === null ? 0 : this.update.pack(e);
			return l.startUpdateNotification(e), l.addKey(e, t), l.addUpdate(e, n), l.endUpdateNotification(e);
		}
	};
	e.UpdateNotificationT = u;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/not-found.js
hp = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.NotFoundT = e.NotFound = void 0;
	var o = a((J(), d(q))), s = rd(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsNotFound(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsNotFound(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		instanceId(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.ContractInstanceId()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		static startNotFound(e) {
			e.startObject(1);
		}
		static addInstanceId(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static endNotFound(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createNotFound(t, n) {
			return e.startNotFound(t), e.addInstanceId(t, n), e.endNotFound(t);
		}
		unpack() {
			return new l(this.instanceId() === null ? null : this.instanceId().unpack());
		}
		unpackTo(e) {
			e.instanceId = this.instanceId() === null ? null : this.instanceId().unpack();
		}
	};
	e.NotFound = c;
	var l = class {
		constructor(e = null) {
			this.instanceId = e;
		}
		pack(e) {
			let t = this.instanceId === null ? 0 : this.instanceId.pack(e);
			return c.createNotFound(e, t);
		}
	};
	e.NotFoundT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/subscribe-response.js
gp = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.SubscribeResponseT = e.SubscribeResponse = void 0;
	var o = a((J(), d(q))), s = id(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsSubscribeResponse(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsSubscribeResponse(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		key(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.ContractKey()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		subscribed() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? !!this.bb.readInt8(this.bb_pos + e) : !1;
		}
		static startSubscribeResponse(e) {
			e.startObject(2);
		}
		static addKey(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addSubscribed(e, t) {
			e.addFieldInt8(1, +t, 0);
		}
		static endSubscribeResponse(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createSubscribeResponse(t, n, r) {
			return e.startSubscribeResponse(t), e.addKey(t, n), e.addSubscribed(t, r), e.endSubscribeResponse(t);
		}
		unpack() {
			return new l(this.key() === null ? null : this.key().unpack(), this.subscribed());
		}
		unpackTo(e) {
			e.key = this.key() === null ? null : this.key().unpack(), e.subscribed = this.subscribed();
		}
	};
	e.SubscribeResponse = c;
	var l = class {
		constructor(e = null, t = !1) {
			this.key = e, this.subscribed = t;
		}
		pack(e) {
			let t = this.key === null ? 0 : this.key.pack(e);
			return c.createSubscribeResponse(e, t, this.subscribed);
		}
	};
	e.SubscribeResponseT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/contract-response-type.js
_p = /* @__PURE__ */ t(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ContractResponseType = void 0, e.unionToContractResponseType = function(e, c) {
		switch (s[e]) {
			case "NONE": return null;
			case "GetResponse": return c(new t.GetResponse());
			case "PutResponse": return c(new r.PutResponse());
			case "UpdateNotification": return c(new a.UpdateNotification());
			case "UpdateResponse": return c(new o.UpdateResponse());
			case "NotFound": return c(new n.NotFound());
			case "SubscribeResponse": return c(new i.SubscribeResponse());
			default: return null;
		}
	}, e.unionListToContractResponseType = function(e, c, l) {
		switch (s[e]) {
			case "NONE": return null;
			case "GetResponse": return c(l, new t.GetResponse());
			case "PutResponse": return c(l, new r.PutResponse());
			case "UpdateNotification": return c(l, new a.UpdateNotification());
			case "UpdateResponse": return c(l, new o.UpdateResponse());
			case "NotFound": return c(l, new n.NotFound());
			case "SubscribeResponse": return c(l, new i.SubscribeResponse());
			default: return null;
		}
	};
	var t = fp(), n = hp(), r = dp(), i = gp(), a = mp(), o = pp(), s;
	{
		let t = s || (e.ContractResponseType = s = {});
		t[t.NONE = 0] = "NONE", t[t.GetResponse = 1] = "GetResponse", t[t.PutResponse = 2] = "PutResponse", t[t.UpdateNotification = 3] = "UpdateNotification", t[t.UpdateResponse = 4] = "UpdateResponse", t[t.NotFound = 5] = "NotFound", t[t.SubscribeResponse = 6] = "SubscribeResponse";
	}
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/contract-response.js
em = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ContractResponseT = e.ContractResponse = void 0;
	var o = a((J(), d(q))), s = _p(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsContractResponse(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsContractResponse(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		contractResponseType() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.readUint8(this.bb_pos + e) : s.ContractResponseType.NONE;
		}
		contractResponse(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.__union(e, this.bb_pos + t) : null;
		}
		static startContractResponse(e) {
			e.startObject(2);
		}
		static addContractResponseType(e, t) {
			e.addFieldInt8(0, t, s.ContractResponseType.NONE);
		}
		static addContractResponse(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static endContractResponse(e) {
			let t = e.endObject();
			return e.requiredField(t, 6), t;
		}
		static createContractResponse(t, n, r) {
			return e.startContractResponse(t), e.addContractResponseType(t, n), e.addContractResponse(t, r), e.endContractResponse(t);
		}
		unpack() {
			return new l(this.contractResponseType(), (() => {
				let e = (0, s.unionToContractResponseType)(this.contractResponseType(), this.contractResponse.bind(this));
				return e === null ? null : e.unpack();
			})());
		}
		unpackTo(e) {
			e.contractResponseType = this.contractResponseType(), e.contractResponse = (() => {
				let e = (0, s.unionToContractResponseType)(this.contractResponseType(), this.contractResponse.bind(this));
				return e === null ? null : e.unpack();
			})();
		}
	};
	e.ContractResponse = c;
	var l = class {
		constructor(e = s.ContractResponseType.NONE, t = null) {
			this.contractResponseType = e, this.contractResponse = t;
		}
		pack(e) {
			let t = e.createObjectOffset(this.contractResponse);
			return c.createContractResponse(e, this.contractResponseType, t);
		}
	};
	e.ContractResponseT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/delegate-key.js
tm = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.DelegateKeyT = e.DelegateKey = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsDelegateKey(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsDelegateKey(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		key(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		keyLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		keyArray() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		codeHash(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		codeHashLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		codeHashArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startDelegateKey(e) {
			e.startObject(2);
		}
		static addKey(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createKeyVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startKeyVector(e, t) {
			e.startVector(1, t, 1);
		}
		static addCodeHash(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createCodeHashVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startCodeHashVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endDelegateKey(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), t;
		}
		static createDelegateKey(t, n, r) {
			return e.startDelegateKey(t), e.addKey(t, n), e.addCodeHash(t, r), e.endDelegateKey(t);
		}
		unpack() {
			return new c(this.bb.createScalarList(this.key.bind(this), this.keyLength()), this.bb.createScalarList(this.codeHash.bind(this), this.codeHashLength()));
		}
		unpackTo(e) {
			e.key = this.bb.createScalarList(this.key.bind(this), this.keyLength()), e.codeHash = this.bb.createScalarList(this.codeHash.bind(this), this.codeHashLength());
		}
	};
	e.DelegateKey = s;
	var c = class {
		constructor(e = [], t = []) {
			this.key = e, this.codeHash = t;
		}
		pack(e) {
			let t = s.createKeyVector(e, this.key), n = s.createCodeHashVector(e, this.codeHash);
			return s.createDelegateKey(e, t, n);
		}
	};
	e.DelegateKeyT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/context-updated.js
nm = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ContextUpdatedT = e.ContextUpdated = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsContextUpdated(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsContextUpdated(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		context(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		contextLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		contextArray() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startContextUpdated(e) {
			e.startObject(1);
		}
		static addContext(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createContextVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startContextVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endContextUpdated(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createContextUpdated(t, n) {
			return e.startContextUpdated(t), e.addContext(t, n), e.endContextUpdated(t);
		}
		unpack() {
			return new c(this.bb.createScalarList(this.context.bind(this), this.contextLength()));
		}
		unpackTo(e) {
			e.context = this.bb.createScalarList(this.context.bind(this), this.contextLength());
		}
	};
	e.ContextUpdated = s;
	var c = class {
		constructor(e = []) {
			this.context = e;
		}
		pack(e) {
			let t = s.createContextVector(e, this.context);
			return s.createContextUpdated(e, t);
		}
	};
	e.ContextUpdatedT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/client-response.js
rm = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ClientResponseT = e.ClientResponse = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsClientResponse(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsClientResponse(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		data(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		dataLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		dataArray() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startClientResponse(e) {
			e.startObject(1);
		}
		static addData(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createDataVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startDataVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endClientResponse(e) {
			return e.endObject();
		}
		static createClientResponse(t, n) {
			return e.startClientResponse(t), e.addData(t, n), e.endClientResponse(t);
		}
		unpack() {
			return new c(this.bb.createScalarList(this.data.bind(this), this.dataLength()));
		}
		unpackTo(e) {
			e.data = this.bb.createScalarList(this.data.bind(this), this.dataLength());
		}
	};
	e.ClientResponse = s;
	var c = class {
		constructor(e = []) {
			this.data = e;
		}
		pack(e) {
			let t = s.createDataVector(e, this.data);
			return s.createClientResponse(e, t);
		}
	};
	e.ClientResponseT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/request-user-input.js
im = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.RequestUserInputT = e.RequestUserInput = void 0;
	var o = a((J(), d(q))), s = rm(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsRequestUserInput(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsRequestUserInput(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		requestId() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.readUint32(this.bb_pos + e) : 0;
		}
		message(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		messageLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		messageArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		responses(e, t) {
			let n = this.bb.__offset(this.bb_pos, 8);
			return n ? (t || new s.ClientResponse()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + n) + e * 4), this.bb) : null;
		}
		responsesLength() {
			let e = this.bb.__offset(this.bb_pos, 8);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		static startRequestUserInput(e) {
			e.startObject(3);
		}
		static addRequestId(e, t) {
			e.addFieldInt32(0, t, 0);
		}
		static addMessage(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createMessageVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startMessageVector(e, t) {
			e.startVector(1, t, 1);
		}
		static addResponses(e, t) {
			e.addFieldOffset(2, t, 0);
		}
		static createResponsesVector(e, t) {
			e.startVector(4, t.length, 4);
			for (let n = t.length - 1; n >= 0; n--) e.addOffset(t[n]);
			return e.endVector();
		}
		static startResponsesVector(e, t) {
			e.startVector(4, t, 4);
		}
		static endRequestUserInput(e) {
			let t = e.endObject();
			return e.requiredField(t, 8), t;
		}
		static createRequestUserInput(t, n, r, i) {
			return e.startRequestUserInput(t), e.addRequestId(t, n), e.addMessage(t, r), e.addResponses(t, i), e.endRequestUserInput(t);
		}
		unpack() {
			return new l(this.requestId(), this.bb.createScalarList(this.message.bind(this), this.messageLength()), this.bb.createObjList(this.responses.bind(this), this.responsesLength()));
		}
		unpackTo(e) {
			e.requestId = this.requestId(), e.message = this.bb.createScalarList(this.message.bind(this), this.messageLength()), e.responses = this.bb.createObjList(this.responses.bind(this), this.responsesLength());
		}
	};
	e.RequestUserInput = c;
	var l = class {
		constructor(e = 0, t = [], n = []) {
			this.requestId = e, this.message = t, this.responses = n;
		}
		pack(e) {
			let t = c.createMessageVector(e, this.message), n = c.createResponsesVector(e, e.createObjectOffsetList(this.responses));
			return c.createRequestUserInput(e, this.requestId, t, n);
		}
	};
	e.RequestUserInputT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/outbound-delegate-msg-type.js
am = /* @__PURE__ */ t(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.OutboundDelegateMsgType = void 0, e.unionToOutboundDelegateMsgType = function(e, a) {
		switch (i[e]) {
			case "NONE": return null;
			case "common_ApplicationMessage": return a(new t.ApplicationMessage());
			case "RequestUserInput": return a(new r.RequestUserInput());
			case "ContextUpdated": return a(new n.ContextUpdated());
			default: return null;
		}
	}, e.unionListToOutboundDelegateMsgType = function(e, a, o) {
		switch (i[e]) {
			case "NONE": return null;
			case "common_ApplicationMessage": return a(o, new t.ApplicationMessage());
			case "RequestUserInput": return a(o, new r.RequestUserInput());
			case "ContextUpdated": return a(o, new n.ContextUpdated());
			default: return null;
		}
	};
	var t = _d(), n = nm(), r = im(), i;
	{
		let t = i || (e.OutboundDelegateMsgType = i = {});
		t[t.NONE = 0] = "NONE", t[t.common_ApplicationMessage = 1] = "common_ApplicationMessage", t[t.RequestUserInput = 2] = "RequestUserInput", t[t.ContextUpdated = 3] = "ContextUpdated";
	}
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/outbound-delegate-msg.js
om = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.OutboundDelegateMsgT = e.OutboundDelegateMsg = void 0;
	var o = a((J(), d(q))), s = am(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsOutboundDelegateMsg(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsOutboundDelegateMsg(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		inboundType() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.readUint8(this.bb_pos + e) : s.OutboundDelegateMsgType.NONE;
		}
		inbound(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.__union(e, this.bb_pos + t) : null;
		}
		static startOutboundDelegateMsg(e) {
			e.startObject(2);
		}
		static addInboundType(e, t) {
			e.addFieldInt8(0, t, s.OutboundDelegateMsgType.NONE);
		}
		static addInbound(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static endOutboundDelegateMsg(e) {
			let t = e.endObject();
			return e.requiredField(t, 6), t;
		}
		static createOutboundDelegateMsg(t, n, r) {
			return e.startOutboundDelegateMsg(t), e.addInboundType(t, n), e.addInbound(t, r), e.endOutboundDelegateMsg(t);
		}
		unpack() {
			return new l(this.inboundType(), (() => {
				let e = (0, s.unionToOutboundDelegateMsgType)(this.inboundType(), this.inbound.bind(this));
				return e === null ? null : e.unpack();
			})());
		}
		unpackTo(e) {
			e.inboundType = this.inboundType(), e.inbound = (() => {
				let e = (0, s.unionToOutboundDelegateMsgType)(this.inboundType(), this.inbound.bind(this));
				return e === null ? null : e.unpack();
			})();
		}
	};
	e.OutboundDelegateMsg = c;
	var l = class {
		constructor(e = s.OutboundDelegateMsgType.NONE, t = null) {
			this.inboundType = e, this.inbound = t;
		}
		pack(e) {
			let t = e.createObjectOffset(this.inbound);
			return c.createOutboundDelegateMsg(e, this.inboundType, t);
		}
	};
	e.OutboundDelegateMsgT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/delegate-response.js
sm = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.DelegateResponseT = e.DelegateResponse = void 0;
	var o = a((J(), d(q))), s = tm(), c = om(), l = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsDelegateResponse(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsDelegateResponse(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		key(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? (e || new s.DelegateKey()).__init(this.bb.__indirect(this.bb_pos + t), this.bb) : null;
		}
		values(e, t) {
			let n = this.bb.__offset(this.bb_pos, 6);
			return n ? (t || new c.OutboundDelegateMsg()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + n) + e * 4), this.bb) : null;
		}
		valuesLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		static startDelegateResponse(e) {
			e.startObject(2);
		}
		static addKey(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static addValues(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createValuesVector(e, t) {
			e.startVector(4, t.length, 4);
			for (let n = t.length - 1; n >= 0; n--) e.addOffset(t[n]);
			return e.endVector();
		}
		static startValuesVector(e, t) {
			e.startVector(4, t, 4);
		}
		static endDelegateResponse(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), t;
		}
		static createDelegateResponse(t, n, r) {
			return e.startDelegateResponse(t), e.addKey(t, n), e.addValues(t, r), e.endDelegateResponse(t);
		}
		unpack() {
			return new u(this.key() === null ? null : this.key().unpack(), this.bb.createObjList(this.values.bind(this), this.valuesLength()));
		}
		unpackTo(e) {
			e.key = this.key() === null ? null : this.key().unpack(), e.values = this.bb.createObjList(this.values.bind(this), this.valuesLength());
		}
	};
	e.DelegateResponse = l;
	var u = class {
		constructor(e = null, t = []) {
			this.key = e, this.values = t;
		}
		pack(e) {
			let t = this.key === null ? 0 : this.key.pack(e), n = l.createValuesVector(e, e.createObjectOffsetList(this.values));
			return l.createDelegateResponse(e, t, n);
		}
	};
	e.DelegateResponseT = u;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/error.js
cm = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.ErrorT = e.Error = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsError(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsError(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		msg(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.__string(this.bb_pos + t, e) : null;
		}
		static startError(e) {
			e.startObject(1);
		}
		static addMsg(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static endError(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createError(t, n) {
			return e.startError(t), e.addMsg(t, n), e.endError(t);
		}
		unpack() {
			return new c(this.msg());
		}
		unpackTo(e) {
			e.msg = this.msg();
		}
	};
	e.Error = s;
	var c = class {
		constructor(e = null) {
			this.msg = e;
		}
		pack(e) {
			let t = this.msg === null ? 0 : e.createString(this.msg);
			return s.createError(e, t);
		}
	};
	e.ErrorT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/generate-rand-data.js
lm = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.GenerateRandDataT = e.GenerateRandData = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsGenerateRandData(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsGenerateRandData(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		wrappedState(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		wrappedStateLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		wrappedStateArray() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startGenerateRandData(e) {
			e.startObject(1);
		}
		static addWrappedState(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createWrappedStateVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startWrappedStateVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endGenerateRandData(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createGenerateRandData(t, n) {
			return e.startGenerateRandData(t), e.addWrappedState(t, n), e.endGenerateRandData(t);
		}
		unpack() {
			return new c(this.bb.createScalarList(this.wrappedState.bind(this), this.wrappedStateLength()));
		}
		unpackTo(e) {
			e.wrappedState = this.bb.createScalarList(this.wrappedState.bind(this), this.wrappedStateLength());
		}
	};
	e.GenerateRandData = s;
	var c = class {
		constructor(e = []) {
			this.wrappedState = e;
		}
		pack(e) {
			let t = s.createWrappedStateVector(e, this.wrappedState);
			return s.createGenerateRandData(e, t);
		}
	};
	e.GenerateRandDataT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/ok.js
um = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.OkT = e.Ok = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsOk(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsOk(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		msg(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.__string(this.bb_pos + t, e) : null;
		}
		static startOk(e) {
			e.startObject(1);
		}
		static addMsg(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static endOk(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), t;
		}
		static createOk(t, n) {
			return e.startOk(t), e.addMsg(t, n), e.endOk(t);
		}
		unpack() {
			return new c(this.msg());
		}
		unpackTo(e) {
			e.msg = this.msg();
		}
	};
	e.Ok = s;
	var c = class {
		constructor(e = null) {
			this.msg = e;
		}
		pack(e) {
			let t = this.msg === null ? 0 : e.createString(this.msg);
			return s.createOk(e, t);
		}
	};
	e.OkT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/stream-chunk.js
dm = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.StreamChunkT = e.StreamChunk = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsStreamChunk(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsStreamChunk(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		streamId() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.readUint32(this.bb_pos + e) : 0;
		}
		index() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.readUint32(this.bb_pos + e) : 0;
		}
		total() {
			let e = this.bb.__offset(this.bb_pos, 8);
			return e ? this.bb.readUint32(this.bb_pos + e) : 0;
		}
		data(e) {
			let t = this.bb.__offset(this.bb_pos, 10);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		dataLength() {
			let e = this.bb.__offset(this.bb_pos, 10);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		dataArray() {
			let e = this.bb.__offset(this.bb_pos, 10);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startStreamChunk(e) {
			e.startObject(4);
		}
		static addStreamId(e, t) {
			e.addFieldInt32(0, t, 0);
		}
		static addIndex(e, t) {
			e.addFieldInt32(1, t, 0);
		}
		static addTotal(e, t) {
			e.addFieldInt32(2, t, 0);
		}
		static addData(e, t) {
			e.addFieldOffset(3, t, 0);
		}
		static createDataVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startDataVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endStreamChunk(e) {
			let t = e.endObject();
			return e.requiredField(t, 10), t;
		}
		static createStreamChunk(t, n, r, i, a) {
			return e.startStreamChunk(t), e.addStreamId(t, n), e.addIndex(t, r), e.addTotal(t, i), e.addData(t, a), e.endStreamChunk(t);
		}
		unpack() {
			return new c(this.streamId(), this.index(), this.total(), this.bb.createScalarList(this.data.bind(this), this.dataLength()));
		}
		unpackTo(e) {
			e.streamId = this.streamId(), e.index = this.index(), e.total = this.total(), e.data = this.bb.createScalarList(this.data.bind(this), this.dataLength());
		}
	};
	e.StreamChunk = s;
	var c = class {
		constructor(e = 0, t = 0, n = 0, r = []) {
			this.streamId = e, this.index = t, this.total = n, this.data = r;
		}
		pack(e) {
			let t = s.createDataVector(e, this.data);
			return s.createStreamChunk(e, this.streamId, this.index, this.total, t);
		}
	};
	e.StreamChunkT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/host-response-type.js
fm = /* @__PURE__ */ t(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.HostResponseType = void 0, e.unionToHostResponseType = function(e, c) {
		switch (s[e]) {
			case "NONE": return null;
			case "ContractResponse": return c(new t.ContractResponse());
			case "DelegateResponse": return c(new n.DelegateResponse());
			case "GenerateRandData": return c(new i.GenerateRandData());
			case "Ok": return c(new a.Ok());
			case "Error": return c(new r.Error());
			case "StreamChunk": return c(new o.StreamChunk());
			default: return null;
		}
	}, e.unionListToHostResponseType = function(e, c, l) {
		switch (s[e]) {
			case "NONE": return null;
			case "ContractResponse": return c(l, new t.ContractResponse());
			case "DelegateResponse": return c(l, new n.DelegateResponse());
			case "GenerateRandData": return c(l, new i.GenerateRandData());
			case "Ok": return c(l, new a.Ok());
			case "Error": return c(l, new r.Error());
			case "StreamChunk": return c(l, new o.StreamChunk());
			default: return null;
		}
	};
	var t = em(), n = sm(), r = cm(), i = lm(), a = um(), o = dm(), s;
	{
		let t = s || (e.HostResponseType = s = {});
		t[t.NONE = 0] = "NONE", t[t.ContractResponse = 1] = "ContractResponse", t[t.DelegateResponse = 2] = "DelegateResponse", t[t.GenerateRandData = 3] = "GenerateRandData", t[t.Ok = 4] = "Ok", t[t.Error = 5] = "Error", t[t.StreamChunk = 6] = "StreamChunk";
	}
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/host-response.js
pm = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.HostResponseT = e.HostResponse = void 0;
	var o = a((J(), d(q))), s = fm(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsHostResponse(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsHostResponse(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		responseType() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.readUint8(this.bb_pos + e) : s.HostResponseType.NONE;
		}
		response(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.__union(e, this.bb_pos + t) : null;
		}
		static startHostResponse(e) {
			e.startObject(2);
		}
		static addResponseType(e, t) {
			e.addFieldInt8(0, t, s.HostResponseType.NONE);
		}
		static addResponse(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static endHostResponse(e) {
			let t = e.endObject();
			return e.requiredField(t, 6), t;
		}
		static finishHostResponseBuffer(e, t) {
			e.finish(t);
		}
		static finishSizePrefixedHostResponseBuffer(e, t) {
			e.finish(t, void 0, !0);
		}
		static createHostResponse(t, n, r) {
			return e.startHostResponse(t), e.addResponseType(t, n), e.addResponse(t, r), e.endHostResponse(t);
		}
		unpack() {
			return new l(this.responseType(), (() => {
				let e = (0, s.unionToHostResponseType)(this.responseType(), this.response.bind(this));
				return e === null ? null : e.unpack();
			})());
		}
		unpackTo(e) {
			e.responseType = this.responseType(), e.response = (() => {
				let e = (0, s.unionToHostResponseType)(this.responseType(), this.response.bind(this));
				return e === null ? null : e.unpack();
			})();
		}
	};
	e.HostResponse = c;
	var l = class {
		constructor(e = s.HostResponseType.NONE, t = null) {
			this.responseType = e, this.response = t;
		}
		pack(e) {
			let t = e.createObjectOffset(this.response);
			return c.createHostResponse(e, this.responseType, t);
		}
	};
	e.HostResponseT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response/user-input-request.js
mm = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.UserInputRequestT = e.UserInputRequest = void 0;
	var o = a((J(), d(q))), s = rm(), c = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsUserInputRequest(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsUserInputRequest(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		requestId() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.readUint32(this.bb_pos + e) : 0;
		}
		message(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		messageLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		messageArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		responses(e, t) {
			let n = this.bb.__offset(this.bb_pos, 8);
			return n ? (t || new s.ClientResponse()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + n) + e * 4), this.bb) : null;
		}
		responsesLength() {
			let e = this.bb.__offset(this.bb_pos, 8);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		static startUserInputRequest(e) {
			e.startObject(3);
		}
		static addRequestId(e, t) {
			e.addFieldInt32(0, t, 0);
		}
		static addMessage(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createMessageVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startMessageVector(e, t) {
			e.startVector(1, t, 1);
		}
		static addResponses(e, t) {
			e.addFieldOffset(2, t, 0);
		}
		static createResponsesVector(e, t) {
			e.startVector(4, t.length, 4);
			for (let n = t.length - 1; n >= 0; n--) e.addOffset(t[n]);
			return e.endVector();
		}
		static startResponsesVector(e, t) {
			e.startVector(4, t, 4);
		}
		static endUserInputRequest(e) {
			let t = e.endObject();
			return e.requiredField(t, 6), e.requiredField(t, 8), t;
		}
		static createUserInputRequest(t, n, r, i) {
			return e.startUserInputRequest(t), e.addRequestId(t, n), e.addMessage(t, r), e.addResponses(t, i), e.endUserInputRequest(t);
		}
		unpack() {
			return new l(this.requestId(), this.bb.createScalarList(this.message.bind(this), this.messageLength()), this.bb.createObjList(this.responses.bind(this), this.responsesLength()));
		}
		unpackTo(e) {
			e.requestId = this.requestId(), e.message = this.bb.createScalarList(this.message.bind(this), this.messageLength()), e.responses = this.bb.createObjList(this.responses.bind(this), this.responsesLength());
		}
	};
	e.UserInputRequest = c;
	var l = class {
		constructor(e = 0, t = [], n = []) {
			this.requestId = e, this.message = t, this.responses = n;
		}
		pack(e) {
			let t = c.createMessageVector(e, this.message), n = c.createResponsesVector(e, e.createObjectOffsetList(this.responses));
			return c.createUserInputRequest(e, this.requestId, t, n);
		}
	};
	e.UserInputRequestT = l;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/host-response.js
hm = /* @__PURE__ */ t(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.UserInputRequestT = e.UserInputRequest = e.UpdateResponseT = e.UpdateResponse = e.UpdateNotificationT = e.UpdateNotification = e.SubscribeResponseT = e.SubscribeResponse = e.StreamChunkT = e.StreamChunk = e.RequestUserInputT = e.RequestUserInput = e.PutResponseT = e.PutResponse = e.OutboundDelegateMsgType = e.OutboundDelegateMsgT = e.OutboundDelegateMsg = e.OkT = e.Ok = e.NotFoundT = e.NotFound = e.HostResponseType = e.HostResponseT = e.HostResponse = e.GetResponseT = e.GetResponse = e.GenerateRandDataT = e.GenerateRandData = e.ErrorT = e.Error = e.DelegateResponseT = e.DelegateResponse = e.DelegateKeyT = e.DelegateKey = e.ContractResponseType = e.ContractResponseT = e.ContractResponse = e.ContextUpdatedT = e.ContextUpdated = e.ClientResponseT = e.ClientResponse = void 0;
	var t = rm();
	Object.defineProperty(e, "ClientResponse", {
		enumerable: !0,
		get: function() {
			return t.ClientResponse;
		}
	}), Object.defineProperty(e, "ClientResponseT", {
		enumerable: !0,
		get: function() {
			return t.ClientResponseT;
		}
	});
	var n = nm();
	Object.defineProperty(e, "ContextUpdated", {
		enumerable: !0,
		get: function() {
			return n.ContextUpdated;
		}
	}), Object.defineProperty(e, "ContextUpdatedT", {
		enumerable: !0,
		get: function() {
			return n.ContextUpdatedT;
		}
	});
	var r = em();
	Object.defineProperty(e, "ContractResponse", {
		enumerable: !0,
		get: function() {
			return r.ContractResponse;
		}
	}), Object.defineProperty(e, "ContractResponseT", {
		enumerable: !0,
		get: function() {
			return r.ContractResponseT;
		}
	});
	var i = _p();
	Object.defineProperty(e, "ContractResponseType", {
		enumerable: !0,
		get: function() {
			return i.ContractResponseType;
		}
	});
	var a = tm();
	Object.defineProperty(e, "DelegateKey", {
		enumerable: !0,
		get: function() {
			return a.DelegateKey;
		}
	}), Object.defineProperty(e, "DelegateKeyT", {
		enumerable: !0,
		get: function() {
			return a.DelegateKeyT;
		}
	});
	var o = sm();
	Object.defineProperty(e, "DelegateResponse", {
		enumerable: !0,
		get: function() {
			return o.DelegateResponse;
		}
	}), Object.defineProperty(e, "DelegateResponseT", {
		enumerable: !0,
		get: function() {
			return o.DelegateResponseT;
		}
	});
	var s = cm();
	Object.defineProperty(e, "Error", {
		enumerable: !0,
		get: function() {
			return s.Error;
		}
	}), Object.defineProperty(e, "ErrorT", {
		enumerable: !0,
		get: function() {
			return s.ErrorT;
		}
	});
	var c = lm();
	Object.defineProperty(e, "GenerateRandData", {
		enumerable: !0,
		get: function() {
			return c.GenerateRandData;
		}
	}), Object.defineProperty(e, "GenerateRandDataT", {
		enumerable: !0,
		get: function() {
			return c.GenerateRandDataT;
		}
	});
	var l = fp();
	Object.defineProperty(e, "GetResponse", {
		enumerable: !0,
		get: function() {
			return l.GetResponse;
		}
	}), Object.defineProperty(e, "GetResponseT", {
		enumerable: !0,
		get: function() {
			return l.GetResponseT;
		}
	});
	var u = pm();
	Object.defineProperty(e, "HostResponse", {
		enumerable: !0,
		get: function() {
			return u.HostResponse;
		}
	}), Object.defineProperty(e, "HostResponseT", {
		enumerable: !0,
		get: function() {
			return u.HostResponseT;
		}
	});
	var d = fm();
	Object.defineProperty(e, "HostResponseType", {
		enumerable: !0,
		get: function() {
			return d.HostResponseType;
		}
	});
	var f = hp();
	Object.defineProperty(e, "NotFound", {
		enumerable: !0,
		get: function() {
			return f.NotFound;
		}
	}), Object.defineProperty(e, "NotFoundT", {
		enumerable: !0,
		get: function() {
			return f.NotFoundT;
		}
	});
	var p = um();
	Object.defineProperty(e, "Ok", {
		enumerable: !0,
		get: function() {
			return p.Ok;
		}
	}), Object.defineProperty(e, "OkT", {
		enumerable: !0,
		get: function() {
			return p.OkT;
		}
	});
	var m = om();
	Object.defineProperty(e, "OutboundDelegateMsg", {
		enumerable: !0,
		get: function() {
			return m.OutboundDelegateMsg;
		}
	}), Object.defineProperty(e, "OutboundDelegateMsgT", {
		enumerable: !0,
		get: function() {
			return m.OutboundDelegateMsgT;
		}
	});
	var h = am();
	Object.defineProperty(e, "OutboundDelegateMsgType", {
		enumerable: !0,
		get: function() {
			return h.OutboundDelegateMsgType;
		}
	});
	var g = dp();
	Object.defineProperty(e, "PutResponse", {
		enumerable: !0,
		get: function() {
			return g.PutResponse;
		}
	}), Object.defineProperty(e, "PutResponseT", {
		enumerable: !0,
		get: function() {
			return g.PutResponseT;
		}
	});
	var _ = im();
	Object.defineProperty(e, "RequestUserInput", {
		enumerable: !0,
		get: function() {
			return _.RequestUserInput;
		}
	}), Object.defineProperty(e, "RequestUserInputT", {
		enumerable: !0,
		get: function() {
			return _.RequestUserInputT;
		}
	});
	var v = dm();
	Object.defineProperty(e, "StreamChunk", {
		enumerable: !0,
		get: function() {
			return v.StreamChunk;
		}
	}), Object.defineProperty(e, "StreamChunkT", {
		enumerable: !0,
		get: function() {
			return v.StreamChunkT;
		}
	});
	var y = gp();
	Object.defineProperty(e, "SubscribeResponse", {
		enumerable: !0,
		get: function() {
			return y.SubscribeResponse;
		}
	}), Object.defineProperty(e, "SubscribeResponseT", {
		enumerable: !0,
		get: function() {
			return y.SubscribeResponseT;
		}
	});
	var b = mp();
	Object.defineProperty(e, "UpdateNotification", {
		enumerable: !0,
		get: function() {
			return b.UpdateNotification;
		}
	}), Object.defineProperty(e, "UpdateNotificationT", {
		enumerable: !0,
		get: function() {
			return b.UpdateNotificationT;
		}
	});
	var x = pp();
	Object.defineProperty(e, "UpdateResponse", {
		enumerable: !0,
		get: function() {
			return x.UpdateResponse;
		}
	}), Object.defineProperty(e, "UpdateResponseT", {
		enumerable: !0,
		get: function() {
			return x.UpdateResponseT;
		}
	});
	var S = mm();
	Object.defineProperty(e, "UserInputRequest", {
		enumerable: !0,
		get: function() {
			return S.UserInputRequest;
		}
	}), Object.defineProperty(e, "UserInputRequestT", {
		enumerable: !0,
		get: function() {
			return S.UserInputRequestT;
		}
	});
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common/secrets-id.js
gm = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})();
	Object.defineProperty(e, "__esModule", { value: !0 }), e.SecretsIdT = e.SecretsId = void 0;
	var o = a((J(), d(q))), s = class e {
		constructor() {
			this.bb = null, this.bb_pos = 0;
		}
		__init(e, t) {
			return this.bb_pos = e, this.bb = t, this;
		}
		static getRootAsSecretsId(t, n) {
			return (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		static getSizePrefixedRootAsSecretsId(t, n) {
			return t.setPosition(t.position() + o.SIZE_PREFIX_LENGTH), (n || new e()).__init(t.readInt32(t.position()) + t.position(), t);
		}
		key(e) {
			let t = this.bb.__offset(this.bb_pos, 4);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		keyLength() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		keyArray() {
			let e = this.bb.__offset(this.bb_pos, 4);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		hash(e) {
			let t = this.bb.__offset(this.bb_pos, 6);
			return t ? this.bb.readUint8(this.bb.__vector(this.bb_pos + t) + e) : 0;
		}
		hashLength() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? this.bb.__vector_len(this.bb_pos + e) : 0;
		}
		hashArray() {
			let e = this.bb.__offset(this.bb_pos, 6);
			return e ? new Uint8Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + e), this.bb.__vector_len(this.bb_pos + e)) : null;
		}
		static startSecretsId(e) {
			e.startObject(2);
		}
		static addKey(e, t) {
			e.addFieldOffset(0, t, 0);
		}
		static createKeyVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startKeyVector(e, t) {
			e.startVector(1, t, 1);
		}
		static addHash(e, t) {
			e.addFieldOffset(1, t, 0);
		}
		static createHashVector(e, t) {
			e.startVector(1, t.length, 1);
			for (let n = t.length - 1; n >= 0; n--) e.addInt8(t[n]);
			return e.endVector();
		}
		static startHashVector(e, t) {
			e.startVector(1, t, 1);
		}
		static endSecretsId(e) {
			let t = e.endObject();
			return e.requiredField(t, 4), e.requiredField(t, 6), t;
		}
		static createSecretsId(t, n, r) {
			return e.startSecretsId(t), e.addKey(t, n), e.addHash(t, r), e.endSecretsId(t);
		}
		unpack() {
			return new c(this.bb.createScalarList(this.key.bind(this), this.keyLength()), this.bb.createScalarList(this.hash.bind(this), this.hashLength()));
		}
		unpackTo(e) {
			e.key = this.bb.createScalarList(this.key.bind(this), this.keyLength()), e.hash = this.bb.createScalarList(this.hash.bind(this), this.hashLength());
		}
	};
	e.SecretsId = s;
	var c = class {
		constructor(e = [], t = []) {
			this.key = e, this.hash = t;
		}
		pack(e) {
			let t = s.createKeyVector(e, this.key), n = s.createHashVector(e, this.hash);
			return s.createSecretsId(e, t, n);
		}
	};
	e.SecretsIdT = c;
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/common.js
_m = /* @__PURE__ */ t(((e) => {
	Object.defineProperty(e, "__esModule", { value: !0 }), e.WasmContractV1T = e.WasmContractV1 = e.UpdateDataType = e.UpdateDataT = e.UpdateData = e.StateUpdateT = e.StateUpdate = e.StateAndDeltaUpdateT = e.StateAndDeltaUpdate = e.SecretsIdT = e.SecretsId = e.RelatedStateUpdateT = e.RelatedStateUpdate = e.RelatedStateAndDeltaUpdateT = e.RelatedStateAndDeltaUpdate = e.RelatedDeltaUpdateT = e.RelatedDeltaUpdate = e.DeltaUpdateT = e.DeltaUpdate = e.ContractType = e.ContractKeyT = e.ContractKey = e.ContractInstanceIdT = e.ContractInstanceId = e.ContractContainerT = e.ContractContainer = e.ContractCodeT = e.ContractCode = e.ApplicationMessageT = e.ApplicationMessage = void 0;
	var t = _d();
	Object.defineProperty(e, "ApplicationMessage", {
		enumerable: !0,
		get: function() {
			return t.ApplicationMessage;
		}
	}), Object.defineProperty(e, "ApplicationMessageT", {
		enumerable: !0,
		get: function() {
			return t.ApplicationMessageT;
		}
	});
	var n = nd();
	Object.defineProperty(e, "ContractCode", {
		enumerable: !0,
		get: function() {
			return n.ContractCode;
		}
	}), Object.defineProperty(e, "ContractCodeT", {
		enumerable: !0,
		get: function() {
			return n.ContractCodeT;
		}
	});
	var r = sd();
	Object.defineProperty(e, "ContractContainer", {
		enumerable: !0,
		get: function() {
			return r.ContractContainer;
		}
	}), Object.defineProperty(e, "ContractContainerT", {
		enumerable: !0,
		get: function() {
			return r.ContractContainerT;
		}
	});
	var i = rd();
	Object.defineProperty(e, "ContractInstanceId", {
		enumerable: !0,
		get: function() {
			return i.ContractInstanceId;
		}
	}), Object.defineProperty(e, "ContractInstanceIdT", {
		enumerable: !0,
		get: function() {
			return i.ContractInstanceIdT;
		}
	});
	var a = id();
	Object.defineProperty(e, "ContractKey", {
		enumerable: !0,
		get: function() {
			return a.ContractKey;
		}
	}), Object.defineProperty(e, "ContractKeyT", {
		enumerable: !0,
		get: function() {
			return a.ContractKeyT;
		}
	});
	var o = od();
	Object.defineProperty(e, "ContractType", {
		enumerable: !0,
		get: function() {
			return o.ContractType;
		}
	});
	var s = cd();
	Object.defineProperty(e, "DeltaUpdate", {
		enumerable: !0,
		get: function() {
			return s.DeltaUpdate;
		}
	}), Object.defineProperty(e, "DeltaUpdateT", {
		enumerable: !0,
		get: function() {
			return s.DeltaUpdateT;
		}
	});
	var c = ld();
	Object.defineProperty(e, "RelatedDeltaUpdate", {
		enumerable: !0,
		get: function() {
			return c.RelatedDeltaUpdate;
		}
	}), Object.defineProperty(e, "RelatedDeltaUpdateT", {
		enumerable: !0,
		get: function() {
			return c.RelatedDeltaUpdateT;
		}
	});
	var l = ud();
	Object.defineProperty(e, "RelatedStateAndDeltaUpdate", {
		enumerable: !0,
		get: function() {
			return l.RelatedStateAndDeltaUpdate;
		}
	}), Object.defineProperty(e, "RelatedStateAndDeltaUpdateT", {
		enumerable: !0,
		get: function() {
			return l.RelatedStateAndDeltaUpdateT;
		}
	});
	var u = dd();
	Object.defineProperty(e, "RelatedStateUpdate", {
		enumerable: !0,
		get: function() {
			return u.RelatedStateUpdate;
		}
	}), Object.defineProperty(e, "RelatedStateUpdateT", {
		enumerable: !0,
		get: function() {
			return u.RelatedStateUpdateT;
		}
	});
	var d = gm();
	Object.defineProperty(e, "SecretsId", {
		enumerable: !0,
		get: function() {
			return d.SecretsId;
		}
	}), Object.defineProperty(e, "SecretsIdT", {
		enumerable: !0,
		get: function() {
			return d.SecretsIdT;
		}
	});
	var f = fd();
	Object.defineProperty(e, "StateAndDeltaUpdate", {
		enumerable: !0,
		get: function() {
			return f.StateAndDeltaUpdate;
		}
	}), Object.defineProperty(e, "StateAndDeltaUpdateT", {
		enumerable: !0,
		get: function() {
			return f.StateAndDeltaUpdateT;
		}
	});
	var p = pd();
	Object.defineProperty(e, "StateUpdate", {
		enumerable: !0,
		get: function() {
			return p.StateUpdate;
		}
	}), Object.defineProperty(e, "StateUpdateT", {
		enumerable: !0,
		get: function() {
			return p.StateUpdateT;
		}
	});
	var m = df();
	Object.defineProperty(e, "UpdateData", {
		enumerable: !0,
		get: function() {
			return m.UpdateData;
		}
	}), Object.defineProperty(e, "UpdateDataT", {
		enumerable: !0,
		get: function() {
			return m.UpdateDataT;
		}
	});
	var h = uf();
	Object.defineProperty(e, "UpdateDataType", {
		enumerable: !0,
		get: function() {
			return h.UpdateDataType;
		}
	});
	var g = ad();
	Object.defineProperty(e, "WasmContractV1", {
		enumerable: !0,
		get: function() {
			return g.WasmContractV1;
		}
	}), Object.defineProperty(e, "WasmContractV1T", {
		enumerable: !0,
		get: function() {
			return g.WasmContractV1T;
		}
	});
})), 
// ../../node_modules/.pnpm/ws@8.23.4/node_modules/ws/browser.js
eh = /* @__PURE__ */ t(((e, t) => {
	t.exports = function() {
		throw Error("ws does not work in the browser. Browser clients must use the native WebSocket object");
	};
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/websocket-interface.js
th = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__setModuleDefault || (Object.create ? (function(e, t) {
		Object.defineProperty(e, "default", {
			enumerable: !0,
			value: t
		});
	}) : function(e, t) {
		e.default = t;
	}), a = n && n.__importStar || (function() {
		var e = function(t) {
			return e = Object.getOwnPropertyNames || function(e) {
				var t = [];
				for (var n in e) Object.prototype.hasOwnProperty.call(e, n) && (t[t.length] = n);
				return t;
			}, e(t);
		};
		return function(t) {
			if (t && t.__esModule) return t;
			var n = {};
			if (t != null) for (var a = e(t), o = 0; o < a.length; o++) a[o] !== "default" && r(n, t, a[o]);
			return i(n, t), n;
		};
	})(), o = n && n.__awaiter || function(e, t, n, r) {
		return new (n ||= Promise)(function(i, a) {
			function o(e) {
				try {
					c(r.next(e));
				} catch (e) {
					a(e);
				}
			}
			function s(e) {
				try {
					c(r.throw(e));
				} catch (e) {
					a(e);
				}
			}
			function c(e) {
				e.done ? i(e.value) : function(e) {
					return e instanceof n ? e : new n(function(t) {
						t(e);
					});
				}(e.value).then(o, s);
			}
			c((r = r.apply(e, t || [])).next());
		});
	}, s = n && n.__importDefault || function(e) {
		return e && e.__esModule ? e : { default: e };
	};
	Object.defineProperty(e, "__esModule", { value: !0 }), e.FreenetWsApi = e.DelegateResponse = e.OutboundDelegateMsg = e.UpdateNotification = e.UpdateResponse = e.GetResponse = e.PutResponse = e.DelegateRequest = e.InboundDelegateMsg = e.DisconnectRequest = e.SubscribeRequest = e.GetRequest = e.UpdateRequest = e.PutRequest = e.DelegateContainer = e.WasmDelegateV1 = e.ContractContainer = e.WasmContractV1 = e.ContractKey = e.RelatedStateAndDeltaUpdate = e.RelatedDeltaUpdate = e.RelatedStateUpdate = e.StateAndDeltaUpdate = e.DeltaUpdate = e.StateUpdate = e.UpdateData = e.ContractType = e.UpdateDataType = void 0;
	var c = a((J(), d(q))), l = s(ed()), u = td(), f = sd(), p = rd(), m = cd(), h = ld(), g = ud(), _ = dd(), v = fd(), y = pd(), b = up(), x = op(), S = df(), C = uf(), w = uf();
	Object.defineProperty(e, "UpdateDataType", {
		enumerable: !0,
		get: function() {
			return w.UpdateDataType;
		}
	});
	var T = od();
	Object.defineProperty(e, "ContractType", {
		enumerable: !0,
		get: function() {
			return T.ContractType;
		}
	});
	var ee = id(), te = dp(), E = fp(), ne = pp(), re = mp(), ie = pm(), ae = hm(), oe = _m();
	e.UpdateData = class extends S.UpdateDataT {
		constructor(e = C.UpdateDataType.NONE, t = null) {
			super(e, t);
		}
	}, e.StateUpdate = class extends y.StateUpdateT {
		constructor(e = []) {
			super(e);
		}
	}, e.DeltaUpdate = class extends m.DeltaUpdateT {
		constructor(e = []) {
			super(e);
		}
	}, e.StateAndDeltaUpdate = class extends v.StateAndDeltaUpdateT {
		constructor(e = [], t = []) {
			super(e, t);
		}
	}, e.RelatedStateUpdate = class extends _.RelatedStateUpdateT {
		constructor(e = null, t = []) {
			super(e, t);
		}
	}, e.RelatedDeltaUpdate = class extends h.RelatedDeltaUpdateT {
		constructor(e = null, t = []) {
			super(e, t);
		}
	}, e.RelatedStateAndDeltaUpdate = class extends g.RelatedStateAndDeltaUpdateT {
		constructor(e = null, t = [], n = []) {
			super(e, t, n);
		}
	};
	var se = class e extends ee.ContractKeyT {
		constructor(e, t) {
			if (e.length !== 32 || t && t.length !== 32) throw TypeError("Invalid array length, expected 32 bytes");
			let n = new p.ContractInstanceIdT(Array.from(e)), r = [];
			t && (r = Array.from(t)), super(n, r);
		}
		static fromInstanceId(t) {
			let n = l.default.decode(t);
			return new e(n);
		}
		bytes() {
			return new Uint8Array(this.instance?.data);
		}
		codePart() {
			return new Uint8Array(this.code);
		}
		encode() {
			let e = new Uint8Array(this.instance?.data);
			return l.default.encode(e);
		}
		get_contract_key() {
			return this;
		}
	};
	e.ContractKey = se, e.WasmContractV1 = class extends oe.WasmContractV1T {
		constructor(e = null, t = [], n = null) {
			super(e, t, n);
		}
	}, e.ContractContainer = class extends f.ContractContainerT {
		constructor(e = oe.ContractType.NONE, t) {
			super(e, t);
		}
	}, e.WasmDelegateV1 = class extends b.WasmDelegateV1T {
		constructor(e = [], t, n) {
			super(e, t, n);
		}
	}, e.DelegateContainer = class extends b.DelegateContainerT {
		constructor(e = b.DelegateType.NONE, t) {
			super(e, t);
		}
	}, e.PutRequest = class extends b.PutT {
		constructor(e = null, t = [], n = null, r = !1, i = !1) {
			super(e, t, n, r, i);
		}
	}, e.UpdateRequest = class extends b.UpdateT {
		constructor(e = null, t = null) {
			let n = e?.get_contract_key();
			super(n, t);
		}
	}, e.GetRequest = class extends b.GetT {
		constructor(e, t = !1, n = !1, r = !1) {
			let i = e.get_contract_key();
			super(i, t, n, r);
		}
	}, e.SubscribeRequest = class extends b.SubscribeT {
		constructor(e = null, t = []) {
			let n = e?.get_contract_key();
			super(n, t);
		}
	}, e.DisconnectRequest = class extends b.DisconnectT {
		constructor(e = null) {
			super(e);
		}
	}, e.InboundDelegateMsg = class extends b.InboundDelegateMsgT {
		constructor(e = b.InboundDelegateMsgType.NONE, t) {
			super(e, t);
		}
	}, e.DelegateRequest = class extends b.DelegateRequestT {
		constructor(e = b.DelegateRequestType.NONE, t) {
			super(e, t);
		}
	};
	var ce = class e extends te.PutResponseT {
		constructor(e) {
			super(e), this.key = e;
		}
		static fromPutResponseT(t) {
			let n = new se(new Uint8Array(t.key?.instance?.data), t.key?.code && t.key.code.length > 0 ? new Uint8Array(t.key.code) : void 0);
			return new e(n);
		}
	};
	e.PutResponse = ce;
	var le = class e extends E.GetResponseT {
		constructor(e, t, n = []) {
			super(e, t, n), this.key = e, this.contract = t, this.state = n;
		}
		static fromGetResponseT(t) {
			let n = new se(new Uint8Array(t.key?.instance?.data), t.key?.code && t.key.code.length > 0 ? new Uint8Array(t.key.code) : void 0);
			return new e(n, t.contract, t.state);
		}
	};
	e.GetResponse = le;
	var ue = class e extends ne.UpdateResponseT {
		constructor(e, t = []) {
			super(e, t), this.key = e, this.summary = t;
		}
		static fromUpdateResponseT(t) {
			let n = new se(new Uint8Array(t.key?.instance?.data), t.key?.code && t.key.code.length > 0 ? new Uint8Array(t.key.code) : void 0);
			return new e(n, t.summary);
		}
	};
	e.UpdateResponse = ue;
	var de = class e extends re.UpdateNotificationT {
		constructor(e, t) {
			super(e, t), this.key = e, this.update = t;
		}
		static fromUpdateNotificationT(t) {
			let n = new se(new Uint8Array(t.key?.instance?.data), t.key?.code && t.key.code.length > 0 ? new Uint8Array(t.key.code) : void 0);
			return new e(n, t.update);
		}
	};
	e.UpdateNotification = de, e.OutboundDelegateMsg = class extends ae.OutboundDelegateMsgT {
		constructor(e = ae.OutboundDelegateMsgType.NONE, t) {
			super(e, t);
		}
	}, e.DelegateResponse = class extends ae.DelegateResponseT {
		constructor(e = null, t = []) {
			super(e, t);
		}
	};
	var fe = "flatbuffers", pe = 3e4, me = /[1-9A-HJ-NP-Za-km-z]/;
	function he(e, t) {
		for (let n = 0;; n += 1) {
			let r = e.indexOf(t, n);
			if (r === -1) return !1;
			let i = r === 0 ? "" : e[r - 1], a = e[r + t.length] ?? "";
			if (!me.test(i) && !me.test(a)) return !0;
			n = r;
		}
	}
	function ge(e) {
		if (!e) return null;
		let t = e instanceof Uint8Array ? e : Uint8Array.from(e);
		return t.length === 32 ? l.default.encode(t) : null;
	}
	function _e(e) {
		return ge(e?.instance?.data);
	}
	e.FreenetWsApi = class {
		constructor(e, t, n) {
			this.reassembly = new u.ReassemblyBuffer(), this.nextStreamId = 0, this.pendingGets = [], this.pendingPuts = [], this.pendingUpdates = [], this.pendingSubscribes = [], this.loneFallbackArmed = !0, this.responseHandler = t;
			let r = n ?? function() {
				if (typeof document > "u") return null;
				let e = document.cookie.split(";");
				for (let t of e) {
					let [e, n] = t.trim().split("=");
					if (e === "authorization") {
						let e = decodeURIComponent(n).split("Bearer ");
						return e.length == 2 ? e[1] : null;
					}
				}
				return null;
			}();
			r && e.searchParams.append("authToken", r), e.searchParams.append("encodingProtocol", fe);
			let i = function() {
				if (typeof WebSocket < "u") return WebSocket;
				try {
					return eh();
				} catch {
					throw Error("No WebSocket implementation found. Install the 'ws' package for Node.js support.");
				}
			}();
			this.ws = new i(e.toString()), this.ws.binaryType = "arraybuffer", this.ws.onmessage = (e) => this.handleResponse(e), this.ws.addEventListener("open", () => {
				n && this.sendRequest(new b.ClientRequestT(b.ClientRequestType.Authenticate, new b.AuthenticateT(n))), t.onOpen();
			}), this.ws.addEventListener("close", (e) => {
				var n;
				this.rejectAllPending(/* @__PURE__ */ Error(`Connection closed: ${e.reason || e.code}`)), (n = t.onClose) == null || n.call(t, e.code, e.reason);
			});
		}
		handleResponse(e) {
			var t, n;
			let r;
			try {
				let t = new c.ByteBuffer(new Uint8Array(e.data));
				r = ie.HostResponse.getRootAsHostResponse(t).unpack();
			} catch (e) {
				return console.log(`found error: ${e}`), /* @__PURE__ */ Error(`${e}`);
			}
			switch (r.responseType) {
				case ae.HostResponseType.ContractResponse:
					let e = r.response;
					switch (e.contractResponseType) {
						case ae.ContractResponseType.PutResponse:
							let r = ce.fromPutResponseT(e.contractResponse);
							this.responseHandler.onContractPut(r), this.resolveMatching(this.pendingPuts, r.key.encode(), r, !0);
							break;
						case ae.ContractResponseType.GetResponse:
							let i = le.fromGetResponseT(e.contractResponse);
							this.responseHandler.onContractGet(i), this.resolveMatching(this.pendingGets, i.key.encode(), i);
							break;
						case ae.ContractResponseType.UpdateResponse:
							let a = ue.fromUpdateResponseT(e.contractResponse);
							this.responseHandler.onContractUpdate(a), this.resolveMatching(this.pendingUpdates, a.key.encode(), a);
							break;
						case ae.ContractResponseType.UpdateNotification:
							let o = de.fromUpdateNotificationT(e.contractResponse);
							this.responseHandler.onContractUpdateNotification(o);
							break;
						case ae.ContractResponseType.NotFound:
							let s = e.contractResponse, c = new Uint8Array(s.instanceId?.data ?? []);
							this.responseHandler.onContractNotFound(c), this.rejectMatching(this.pendingGets, ge(c), /* @__PURE__ */ Error("Contract not found"));
							break;
						case ae.ContractResponseType.SubscribeResponse:
							let l = e.contractResponse, u = new se(new Uint8Array(l.key?.instance?.data ?? []), l.key?.code && l.key.code.length > 0 ? new Uint8Array(l.key.code) : void 0);
							(n = (t = this.responseHandler).onSubscribeResponse) == null || n.call(t, u, l.subscribed), l.subscribed ? this.resolveMatching(this.pendingSubscribes, u.encode(), void 0) : this.rejectMatching(this.pendingSubscribes, u.encode(), /* @__PURE__ */ Error(`Host reported contract ${u.encode()} as not subscribed`));
							break;
						default:
							let d = "Contract response type not implemented";
							console.log(d);
							let f = { cause: d };
							this.responseHandler.onErr(f);
					}
					break;
				case ae.HostResponseType.DelegateResponse:
					let i = r.response;
					this.responseHandler.onDelegateResponse(i);
					break;
				case ae.HostResponseType.Ok: break;
				case ae.HostResponseType.Error:
					let a = r.response.msg, o = typeof a == "string" ? a : a instanceof Uint8Array ? new TextDecoder().decode(a) : "unknown error", s = { cause: o };
					this.responseHandler.onErr(s), this.rejectForError(o);
					break;
				case ae.HostResponseType.StreamChunk: {
					let e = r.response;
					try {
						let t = this.reassembly.receiveChunk(e.streamId, e.index, e.total, new Uint8Array(e.data));
						if (t !== null) {
							let e = { data: t.buffer };
							this.handleResponse(e);
						}
					} catch (t) {
						let n = { cause: `Stream reassembly error: ${t}` };
						this.responseHandler.onErr(n), e.streamId !== void 0 && this.reassembly.removeStream(e.streamId);
					}
					break;
				}
				default:
					let c = "Received wrong HostResponse type";
					console.log(c);
					let l = { cause: c };
					this.responseHandler.onErr(l);
			}
		}
		sendRequest(e) {
			let t = new c.Builder(1024);
			b.ClientRequest.finishClientRequestBuffer(t, e.pack(t));
			let n = t.asUint8Array();
			n.byteLength > u.CHUNK_THRESHOLD ? this.sendChunked(n) : this.ws.send(n);
		}
		sendChunked(e) {
			let t = this.nextStreamId++, n = Math.ceil(e.byteLength / u.CHUNK_SIZE);
			for (let r = 0; r < n; r++) {
				let i = r * u.CHUNK_SIZE, a = Math.min(i + u.CHUNK_SIZE, e.byteLength), o = new x.StreamChunkT(t, r, n, Array.from(e.subarray(i, a))), s = new b.ClientRequestT(b.ClientRequestType.StreamChunk, o), l = new c.Builder(a - i + 128);
				b.ClientRequest.finishClientRequestBuffer(l, s.pack(l)), this.ws.send(l.asUint8Array());
			}
		}
		awaitResponse(e, t) {
			return new Promise((n, r) => {
				let i = setTimeout(() => {
					let t = e.findIndex((e) => e.timer === i);
					t !== -1 && e.splice(t, 1), this.disarmLoneFallback(e), r(/* @__PURE__ */ Error("Request timeout"));
				}, pe);
				e.push({
					resolve: n,
					reject: r,
					timer: i,
					key: t
				});
			});
		}
		get allPendingQueues() {
			return [
				this.pendingGets,
				this.pendingPuts,
				this.pendingUpdates,
				this.pendingSubscribes
			];
		}
		takeMatching(e, t, n = !1) {
			let r = [];
			if (t !== null) {
				r = e.filter((e) => e.key === t);
				for (let t of r) e.splice(e.indexOf(t), 1);
			}
			r.length === 0 && n && this.loneFallbackArmed && e.length === 1 && (r = e.splice(0, 1));
			for (let e of r) clearTimeout(e.timer);
			return r;
		}
		disarmLoneFallback(e) {
			e === this.pendingPuts && (this.loneFallbackArmed = !1);
		}
		resolveMatching(e, t, n, r = !1) {
			for (let i of this.takeMatching(e, t, r)) i.resolve(n);
		}
		rejectMatching(e, t, n) {
			let r = this.takeMatching(e, t);
			r.length > 0 && this.disarmLoneFallback(e);
			for (let e of r) e.reject(n);
		}
		rejectForError(e) {
			let t = Error(e), n = !1;
			for (let r of this.allPendingQueues) {
				let i = r.find((t) => t.key !== null && he(e, t.key))?.key;
				i !== void 0 && (n = !0, this.rejectMatching(r, i, t));
			}
			n || this.rejectAllPending(t);
		}
		rejectAllPending(e) {
			for (let t of this.allPendingQueues) for (; t.length > 0;) {
				let n = t.shift();
				clearTimeout(n.timer), this.disarmLoneFallback(t), n.reject(e);
			}
		}
		put(e) {
			return o(this, void 0, void 0, function* () {
				return this.sendRequest(new b.ClientRequestT(b.ClientRequestType.ContractRequest, new b.ContractRequestT(b.ContractRequestType.Put, e))), this.awaitResponse(this.pendingPuts, function(e) {
					return _e(e.container?.contract?.key);
				}(e));
			});
		}
		update(e) {
			return o(this, void 0, void 0, function* () {
				return this.sendRequest(new b.ClientRequestT(b.ClientRequestType.ContractRequest, new b.ContractRequestT(b.ContractRequestType.Update, e))), this.awaitResponse(this.pendingUpdates, _e(e.key));
			});
		}
		get(e) {
			return o(this, void 0, void 0, function* () {
				return this.sendRequest(new b.ClientRequestT(b.ClientRequestType.ContractRequest, new b.ContractRequestT(b.ContractRequestType.Get, e))), this.awaitResponse(this.pendingGets, _e(e.key));
			});
		}
		subscribe(e) {
			return o(this, void 0, void 0, function* () {
				return this.sendRequest(new b.ClientRequestT(b.ClientRequestType.ContractRequest, new b.ContractRequestT(b.ContractRequestType.Subscribe, e))), this.awaitResponse(this.pendingSubscribes, _e(e.key));
			});
		}
		disconnect(e) {
			return o(this, void 0, void 0, function* () {
				this.sendRequest(new b.ClientRequestT(b.ClientRequestType.Disconnect, e));
			});
		}
	};
})), 
// ../../node_modules/.pnpm/@freenetorg+freenet-stdlib@0.4.0/node_modules/@freenetorg/freenet-stdlib/dist/src/index.js
nh = /* @__PURE__ */ t(((e, t, n) => {
	var r = n && n.__createBinding || (Object.create ? (function(e, t, n, r) {
		r === void 0 && (r = n);
		var i = Object.getOwnPropertyDescriptor(t, n);
		(!i || ("get" in i ? !t.__esModule : i.writable || i.configurable)) && (i = {
			enumerable: !0,
			get: function() {
				return t[n];
			}
		}), Object.defineProperty(e, r, i);
	}) : (function(e, t, n, r) {
		r === void 0 && (r = n), e[r] = t[n];
	})), i = n && n.__exportStar || function(e, t) {
		for (var n in e) n !== "default" && !Object.prototype.hasOwnProperty.call(t, n) && r(t, e, n);
	};
	Object.defineProperty(e, "__esModule", { value: !0 }), i(th(), e), i(td(), e);
})), 
// ../media/src/transport.ts
rh = class {
	constructor({ client: e, connect: t, wasm: n, wasmHash: r = cs, timeoutMs: i = 3e4 }) {
		if (!n || !(n instanceof Uint8Array) && !Array.isArray(n)) throw new f("INVALID", "Media contract WASM missing");
		if (this.wasm = Uint8Array.from(n), typeof r == "string" && (r = new Uint8Array(r.match(/../g).map((e) => parseInt(e, 16)))), this.wasmHash = Uint8Array.from(r), hs(this.wasmHash) !== "0ec077312ec9305646932a55485299c5b26efa7c966ff2d29779eacd6d276f7b") throw new f("UNSUPPORTED", "Unexpected media contract WASM hash");
		this.client = e, this.connect = t, this.timeoutMs = i, this.queue = Promise.resolve(), this.stats = {
			puts: 0,
			gets: 0,
			bytesPut: 0,
			bytesGet: 0
		};
	}
	async rawClient() {
		if (this.client) {
			let e = this.client.ws;
			if (!e || e.readyState === void 0 || e.readyState === 1) return this.client;
			this.resetClient();
		}
		if (!this.connect) throw new f("OFFLINE", "No Freenet connection");
		return this.client = await this.connect(), this.client;
	}
	resetClient() {
		let e = this.client;
		this.client = null;
		try {
			e?.ws?.close();
		} catch {}
	}
	serialize(e, t) {
		let n = async () => {
			if (t?.aborted) throw new f("CANCELLED", "Request cancelled");
			let n;
			try {
				n = await this.rawClient();
			} catch (e) {
				throw this.classify(e);
			}
			return new Promise((r, i) => {
				let a = !1, o = (e, n) => {
					a || (a = !0, clearTimeout(c), t?.removeEventListener?.("abort", s), e ? e instanceof f ? i(e) : i(this.classify(e)) : r(n));
				}, s = () => {
					this.resetClient(), o(new f("CANCELLED", "Request cancelled"));
				}, c = setTimeout(() => {
					this.resetClient(), o(new f("TIMEOUT", "Freenet request timed out"));
				}, this.timeoutMs);
				t?.addEventListener?.("abort", s, { once: !0 }), Promise.resolve().then(() => e(n)).then((e) => o(null, e), (e) => {
					/timeout|disconnect|closed/i.test(String(e?.message || e)) && this.resetClient(), o(e);
				});
			});
		}, r = this.queue.then(n, n);
		return this.queue = r.catch(() => {}), r;
	}
	classify(e) {
		let t = String(e?.message || e);
		return /not found|missing contract/i.test(t) ? new f("NOT_FOUND", "Object not found") : /timeout/i.test(t) ? new f("TIMEOUT", "Freenet request timed out") : /disconnect|closed|connect/i.test(t) ? new f("OFFLINE", "Freenet transport unavailable") : /invalid|verification|hash/i.test(t) ? new f("CORRUPT", "Object rejected by contract: " + t) : e instanceof f ? e : new f("INVALID", t);
	}
	async capabilities() {
		return {
			maxObjectBytes: ls[1],
			correlatedRequests: !1,
			fifo: !0
		};
	}
	async deriveKey(e, t) {
		return ac(t, e);
	}
	async putImmutable(e, t, n, r) {
		let i = n instanceof Uint8Array ? n : new Uint8Array(n);
		cc(e, i);
		let a = ic(e.kind, i);
		if (!t || a.length !== t.length || a.some((e, n) => e !== t[n])) throw new f("INVALID", "Params do not match state");
		let o = await Promise.resolve().then(() => /* @__PURE__ */ u(nh(), 1)), { ContractCodeT: s } = await Promise.resolve().then(() => /* @__PURE__ */ u(_m(), 1)), { RelatedContractsT: c } = await Promise.resolve().then(() => /* @__PURE__ */ u(up(), 1)), l = new o.ContractKey(Array.from(e.key), Array.from(this.wasmHash)), d = new s(Array.from(this.wasm), Array.from(this.wasmHash)), p = new o.WasmContractV1(d, Array.from(t), l), m = new o.ContractContainer(o.ContractType.WasmContractV1, p), h = await this.serialize((e) => e.put(new o.PutRequest(m, Array.from(i), new c([]), !0)), r);
		if (this.stats.puts++, this.stats.bytesPut += i.length, h && h.key) {
			let t = typeof h.key.bytes == "function" ? h.key.bytes() : h.key.instance?.data;
			if (!t || hs(t) !== hs(e.key)) throw new f("INVALID", "Unexpected Freenet instance key");
		}
		return {
			key: _s(e.key),
			idempotent: !1,
			scope: "network"
		};
	}
	async get(e, t) {
		let n = sc(e);
		if (hs(n.code) !== hs(this.wasmHash)) throw new f("UNSUPPORTED", "Unapproved object code hash");
		let r = await Promise.resolve().then(() => /* @__PURE__ */ u(nh(), 1)), i = new r.ContractKey(Array.from(n.key), Array.from(this.wasmHash)), a = await this.serialize((e) => e.get(new r.GetRequest(i, !1, !1)), t), o = a?.state instanceof Uint8Array ? Uint8Array.from(a.state) : Uint8Array.from(a?.state || []);
		return cc(n, o, this.wasmHash), this.stats.gets++, this.stats.bytesGet += o.length, {
			ref: n,
			state: o,
			params: ic(n.kind, o)
		};
	}
};
new TextEncoder();
var ih = class {
	constructor() {
		this.map = /* @__PURE__ */ new Map(), this.persistent = !1;
	}
	get(e) {
		let t = this.map.get(e);
		return t === void 0 ? void 0 : Uint8Array.from(t);
	}
	set(e, t) {
		this.map.set(e, Uint8Array.from(t));
	}
	delete(e) {
		this.map.delete(e);
	}
	list(e = "") {
		return [...this.map.keys()].filter((t) => t.startsWith(e));
	}
	byteSize() {
		let e = 0;
		for (let t of this.map.values()) e += t.length;
		return e;
	}
}, 
// ../media/src/media.ts
ah = new TextEncoder(), oh = new TextDecoder("utf-8", { fatal: !0 }), sh = (e) => new Promise((t) => setTimeout(t, e)), ch = (e, t) => e.length === t.length && e.every((e, n) => e === t[n]), lh = /* @__PURE__ */ new Set([
	"INVALID",
	"UNSUPPORTED",
	"TOO_LARGE",
	"UNAUTHENTICATED",
	"CORRUPT",
	"INSUFFICIENT_SHARDS",
	"KEY_UNAVAILABLE",
	"QUOTA",
	"CANCELLED"
]);
function uh(e) {
	return {
		v: 1,
		mode: e.mode,
		mediaId: _s(e.mediaId),
		bindingId: _s(e.bindingId),
		conversationId: _s(e.conversationId),
		authorId: _s(e.authorId),
		epoch: e.epoch,
		manifest: fh(e.manifest),
		profile: e.profile,
		...e.dek ? { dek: _s(e.dek) } : {}
	};
}
function dh(e) {
	return {
		v: 1,
		mode: e.mode,
		mediaId: ec(e.mediaId),
		bindingId: ec(e.bindingId),
		conversationId: ec(e.conversationId),
		authorId: ec(e.authorId),
		epoch: e.epoch,
		manifest: ph(e.manifest),
		profile: e.profile,
		...e.dek ? { dek: ec(e.dek) } : {}
	};
}
function fh(e) {
	return {
		code: _s(e.code),
		key: _s(e.key),
		kind: e.kind,
		len: e.len,
		hash: _s(e.hash)
	};
}
function ph(e) {
	return sc({
		code: ec(e.code),
		key: ec(e.key),
		kind: e.kind,
		len: e.len,
		hash: ec(e.hash)
	});
}
var mh = (e) => e === "shard" ? 0 : e === "thumbnail" ? 1 : 2;
async function hh(e, t, n) {
	let r = Math.max(1, Math.min(Number(t) || 1, e.length)), i = 0, a;
	if (await Promise.all(Array.from({ length: r }, async () => {
		for (; !a;) {
			let t = i++;
			if (t >= e.length) return;
			try {
				await n(e[t], t);
			} catch (e) {
				a ||= e;
				return;
			}
		}
	})), a) throw a;
}
var gh = class {
	constructor({ transport: e, store: t = new ih(), vault: n = null, limits: r = {}, sleepFn: i = sh, retryAttempts: a = 3, retryBaseMs: o = 500, now: s = () => Date.now(), randomBytes: c = mo } = {}) {
		if (!e) throw new f("INVALID", "FreeMedia requires a transport");
		this.transport = e, this.store = t, this.vault = n, this.limits = {
			...us,
			...r
		}, this.sleep = i, this.retryAttempts = a, this.retryBaseMs = o, this.now = s, this.randomBytes = c, this.jobs = /* @__PURE__ */ new Map(), this.descriptors = /* @__PURE__ */ new Map();
	}
	_get(e) {
		try {
			return this.store.get(e);
		} catch {}
	}
	_put(e, t) {
		this.store.set(e, t);
	}
	_delete(e) {
		this.store.delete(e);
	}
	_json(e) {
		let t = this._get(e);
		if (!t) return null;
		try {
			return JSON.parse(oh.decode(t));
		} catch {
			return null;
		}
	}
	_putJson(e, t) {
		this._put(e, ah.encode(JSON.stringify(t)));
	}
	_seal(e) {
		if (!this.vault) throw new f("KEY_UNAVAILABLE", "A vault is required to persist private metadata");
		return this.vault.seal(e);
	}
	_open(e) {
		if (!this.vault) throw new f("KEY_UNAVAILABLE", "A vault is required to open sealed metadata");
		return this.vault.open(e);
	}
	_cacheObject(e, t) {
		cc(e, t);
		let n = "obj:" + dc(e), r = this._get(n);
		r && ch(r, t) ? this._touch(dc(e)) : (this._put(n, t), this._putJson("meta:" + dc(e), {
			size: t.length,
			lastAccess: this.now(),
			pinned: !1
		}), this._evict());
	}
	_touch(e) {
		let t = this._json("meta:" + e);
		t && (t.lastAccess = this.now(), this._putJson("meta:" + e, t));
	}
	_pinnedKeys() {
		let e = /* @__PURE__ */ new Set();
		for (let t of this.store.list ? this.store.list("pin:") : []) {
			let n = this._json(t);
			if (n) {
				if (n.sealed) try {
					n = JSON.parse(oh.decode(this._open(ec(n.sealed))));
				} catch {
					continue;
				}
				for (let t of n.objectKeys || []) e.add(t);
			}
		}
		return e;
	}
	_evict() {
		let e = this._pinnedKeys(), t = 0, n = [];
		for (let e of this.store.list ? this.store.list("obj:") : []) {
			let r = this._get(e), i = e.slice(4), a = this._json("meta:" + i) || {
				size: r?.length || 0,
				lastAccess: 0
			};
			t += r?.length || 0, n.push({
				k: e,
				rk: i,
				size: r?.length || 0,
				lastAccess: a.lastAccess || 0
			});
		}
		if (!(t <= this.limits.cacheBytes)) {
			n.sort((t, n) => +!!e.has(t.rk) - !!e.has(n.rk) || t.lastAccess - n.lastAccess);
			for (let r of n) {
				if (t <= this.limits.cacheBytes) break;
				e.has(r.rk) || (this._delete(r.k), this._delete("meta:" + r.rk), t -= r.size);
			}
		}
	}
	_cachedObject(e) {
		let t = "obj:" + dc(e), n = this._get(t);
		if (!n) return null;
		try {
			return cc(e, n), n;
		} catch {
			return this._delete(t), this._delete("meta:" + dc(e)), null;
		}
	}
	_putDescriptor(e) {
		let t = hs(e.mediaId);
		this.descriptors.set(t, e);
		let n = ah.encode(JSON.stringify(uh(e)));
		e.mode === "private" && this.store.persistent ? this._put("sdesc:" + t, this._seal(n)) : this._put("desc:" + t, n);
	}
	_getDescriptor(e) {
		if (this.descriptors.has(e)) return this.descriptors.get(e);
		let t = this._get("desc:" + e);
		if (!t) {
			let n = this._get("sdesc:" + e);
			if (!n) return null;
			t = this._open(n);
		}
		try {
			let n = dh(JSON.parse(oh.decode(t)));
			return this.descriptors.set(e, n), n;
		} catch {
			return null;
		}
	}
	_serializeJob(e) {
		return JSON.stringify({
			...e,
			descriptor: uh(e.descriptor),
			objects: e.objects.map((e) => ({
				...e,
				ref: fh(e.ref)
			}))
		});
	}
	_parseJob(e) {
		let t = JSON.parse(oh.decode(e));
		t.descriptor = dh(t.descriptor);
		for (let e of t.objects) e.ref = ph(e.ref);
		return t;
	}
	_saveJob(e) {
		e.updatedAt = this.now();
		let t = ah.encode(this._serializeJob(e));
		e.mode === "private" && this.store.persistent ? (this._put("sjob:" + e.jobId, this._seal(t)), this._delete("job:" + e.jobId)) : this._put("job:" + e.jobId, t), this.jobs.set(e.jobId, e);
	}
	_loadJob(e) {
		if (this.jobs.has(e)) return this.jobs.get(e);
		let t = this._get("job:" + e);
		if (!t) {
			let n = this._get("sjob:" + e);
			n && (t = this._open(n));
		}
		if (!t) return null;
		let n = this._parseJob(t);
		return this.jobs.set(e, n), n;
	}
	_allJobs() {
		let e = /* @__PURE__ */ new Set();
		for (let t of ["job:", "sjob:"]) for (let n of this.store.list ? this.store.list(t) : []) e.add(n.slice(t.length));
		for (let t of this.jobs.keys()) e.add(t);
		let t = [];
		for (let n of e) try {
			let e = this._loadJob(n);
			e && t.push(e);
		} catch {}
		return t;
	}
	async _retry(e, { signal: t, label: n = "" } = {}) {
		let r;
		for (let n = 0; n < this.retryAttempts; n++) {
			if (t?.aborted) throw new f("CANCELLED", "Operation cancelled");
			try {
				return await e(n);
			} catch (e) {
				if (r = e instanceof f ? e : new f("OFFLINE", e?.message || String(e)), lh.has(r.code) || r.code === "OFFLINE" && n === this.retryAttempts - 1) break;
				if (n < this.retryAttempts - 1) {
					let e = this.retryBaseMs * 2 ** n, t = e ? Math.floor(Math.random() * e) + 1 : 0;
					await this.sleep(t);
				}
			}
		}
		throw r;
	}
	async prepare(e, t = {}) {
		let n = iu(e, {
			...t,
			random: t.random || this.randomBytes,
			maxBytes: t.maxBytes ?? this.limits.fileBytes
		}), r = n.descriptor, i = {
			v: 1,
			jobId: n.jobId,
			phase: "OBJECTS_STAGED",
			mode: n.mode,
			createdAt: this.now(),
			descriptor: r,
			reference: null,
			objects: n.objects.map((e) => ({
				role: e.role,
				...e.stripe === void 0 ? {} : { stripe: e.stripe },
				...e.slot === void 0 ? {} : { slot: e.slot },
				ref: e.ref,
				params: _s(e.params)
			})),
			receipts: {},
			evidence: {}
		};
		i.reference = eu(r);
		for (let e of n.objects) this._cacheObject(e.ref, e.state);
		return this._putDescriptor(r), this._saveJob(i), {
			jobId: i.jobId,
			bindingId: n.bindingId,
			mediaId: n.mediaId,
			mode: n.mode,
			phase: i.phase,
			reference: i.reference,
			objectCount: i.objects.length,
			descriptor: r
		};
	}
	async upload(e, { signal: t, commit: n, onProgress: r, verifyCommitAudience: i, audience: a } = {}) {
		let o = this._loadJob(e);
		if (!o) throw new f("NOT_FOUND", "Unknown upload job");
		if (o.phase === "COMMITTED") return o.reference;
		o.descriptor;
		let s = (e) => {
			try {
				r?.(e);
			} catch {}
		}, c = [...o.objects].sort((e, t) => mh(e.role) - mh(t.role));
		try {
			o.phase = "SHARDS_PUT", this._saveJob(o);
			let e = c.reduce((e, t) => e + (this._cachedObject(t.ref)?.length || 0), 0), r = 0;
			if (await hh(c, this.limits.activeTransfers, async (n) => {
				if (t?.aborted) throw new f("CANCELLED", "Upload cancelled");
				let i = this._cachedObject(n.ref);
				if (!i) throw new f("CORRUPT_CACHE", "Staged object bytes are missing");
				let a = ec(n.params), c = dc(n.ref);
				o.receipts[c]?.put ? r += i.length : (await this._retry(() => this.transport.putImmutable(n.ref, a, i, t), { signal: t }), o.receipts[c] = {
					put: !0,
					at: this.now()
				}, o.evidence[c] = {
					...o.evidence[c] || {},
					PUT_ACCEPTED: this.now()
				}, this._saveJob(o), r += i.length, s({
					phase: "SHARDS_PUT",
					object: n.role,
					doneBytes: r,
					totalBytes: e
				}));
			}), i && await i(a), t?.aborted) throw new f("CANCELLED", "Upload cancelled");
			if (n) {
				try {
					o.phase = "COMMIT_PENDING", this._saveJob(o), await n(o.reference);
				} catch (e) {
					throw o.lastError = String(e?.message || e), this._saveJob(o), e;
				}
				o.phase = "COMMITTED", o.committedAt = this.now(), this._saveJob(o), s({
					phase: "COMMITTED",
					reference: o.reference
				});
			} else o.phase = "PUT_ACKED", this._saveJob(o), s({
				phase: "PUT_ACKED",
				reference: o.reference
			});
			return o.reference;
		} catch (e) {
			if (e instanceof f && e.code === "CANCELLED") o.phase !== "COMMITTED" && (o.phase = "CANCELED", this._saveJob(o));
			else if (o.phase !== "COMMITTED") {
				o.phase = o.phase === "COMMIT_PENDING" ? "COMMIT_PENDING" : "RETRY_WAIT", o.lastError = String(e?.message || e);
				try {
					this._saveJob(o);
				} catch {}
			}
			throw e;
		}
	}
	async commitJob(e, t) {
		let n = this._loadJob(e);
		if (!n) throw new f("NOT_FOUND", "Unknown upload job");
		if (n.phase === "COMMITTED") return n.reference;
		if (![
			"VERIFIED",
			"PUT_ACKED",
			"PUT_ACCEPTED",
			"COMMIT_PENDING",
			"RETRY_WAIT",
			"CANCELED",
			"SHARDS_PUT",
			"VERIFYING"
		].includes(n.phase)) throw new f("INVALID", "Job is not ready to commit");
		let r = eu(n.descriptor);
		return n.reference = r, n.phase = "COMMIT_PENDING", this._saveJob(n), await t(r), n.phase = "COMMITTED", n.committedAt = this.now(), this._saveJob(n), r;
	}
	async cancel(e) {
		let t = this._loadJob(e);
		if (!t) throw new f("NOT_FOUND", "Unknown upload job");
		if (t.phase === "COMMITTED") throw new f("INVALID", "Committed messages cannot be unsent");
		return t.phase = "CANCELED", this._saveJob(t), {
			jobId: e,
			phase: t.phase
		};
	}
	async _fetchRef(e, { signal: t, cache: n = !0, attempts: r } = {}) {
		if (n) {
			let t = this._cachedObject(e);
			if (t) return {
				state: t,
				source: "cache"
			};
		}
		let i, a = r ?? this.retryAttempts;
		for (let n = 0; n < a; n++) {
			if (t?.aborted) throw new f("CANCELLED", "Download cancelled");
			try {
				let n = await this.transport.get(e, t);
				if (!(n?.state instanceof Uint8Array)) throw new f("CORRUPT", "Transport returned no state");
				return cc(e, n.state), this._cacheObject(e, n.state), {
					state: n.state,
					source: "network"
				};
			} catch (e) {
				if (i = e instanceof f ? e : new f("OFFLINE", e?.message || String(e)), !["TIMEOUT", "OFFLINE"].includes(i.code)) break;
				if (n < a - 1) {
					let e = this.retryBaseMs * 2 ** n;
					await this.sleep(e ? Math.floor(Math.random() * e) + 1 : 0);
				}
			}
		}
		throw i;
	}
	_resolveDescriptor(e, t = {}) {
		let n;
		if (typeof e == "string") {
			let t = /^[0-9a-fA-F]{64}$/.test(e) ? e.toLowerCase() : null;
			if (!t) try {
				let n = ec(e);
				n.length === 32 && (t = hs(n));
			} catch {}
			if (t) {
				if (!(n = this._getDescriptor(t))) {
					let e = this._readPin(t);
					e?.descriptor && (n = dh(e.descriptor));
				}
				if (!n) throw new f("KEY_UNAVAILABLE", "Unknown media descriptor");
			} else try {
				n = tu(JSON.parse(e));
			} catch {
				throw new f("INVALID", "Invalid media record");
			}
		} else if (e && e.kind === "media") n = tu(e);
		else if (e && e.manifest && e.v === 1) n = e;
		else if (e && e.mediaId instanceof Uint8Array) n = e;
		else if (e instanceof Uint8Array && e.length === 32) {
			if (!(n = this._getDescriptor(hs(e)))) {
				let t = this._readPin(hs(e));
				t?.descriptor && (n = dh(t.descriptor));
			}
			if (!n) throw new f("KEY_UNAVAILABLE", "Unknown media descriptor");
		} else throw new f("INVALID", "Invalid media record");
		if (n.mode === "private" && !n.dek) throw new f("KEY_UNAVAILABLE", "Private media key is unavailable");
		let r = t.context || t;
		if (t.requireContext !== !1) {
			if (r.conversationId === void 0 || r.authorId === void 0) throw new f("UNAUTHENTICATED", "Missing conversation context");
			{
				let e = n;
				if (!r) throw new f("UNAUTHENTICATED", "Missing conversation context");
				let t = (e, t) => e && t && e.length === t.length && e.every((e, n) => e === t[n]), i = (e) => e instanceof Uint8Array ? e : new TextEncoder().encode(String(e ?? ""));
				if (r.conversationId != null && !t(e.conversationId, i(r.conversationId))) throw new f("UNAUTHENTICATED", "Attachment belongs to another conversation");
				if (r.authorId != null && !t(e.authorId, i(r.authorId))) throw new f("UNAUTHENTICATED", "Attachment author mismatch");
				if (r.epoch != null && e.epoch !== r.epoch) throw new f("UNAUTHENTICATED", "Attachment epoch mismatch");
				if (r.mode != null && e.mode !== r.mode) throw new f("UNAUTHENTICATED", "Attachment privacy mode mismatch");
			}
		}
		return n;
	}
	_context(e) {
		return {
			mediaId: e.mediaId,
			bindingId: e.bindingId,
			conversationId: e.conversationId,
			authorId: e.authorId,
			epoch: e.epoch
		};
	}
	async _loadManifest(e, { signal: t } = {}) {
		let n, r;
		try {
			n = (await this._fetchRef(e.manifest, { signal: t })).state;
		} catch (e) {
			if (e instanceof f && e.code === "CORRUPT") throw new f("MANIFEST_UNAVAILABLE", "Manifest failed verification");
			if (e instanceof f && [
				"NOT_FOUND",
				"TIMEOUT",
				"OFFLINE"
			].includes(e.code)) {
				let t = new f("MANIFEST_UNAVAILABLE", "Manifest is unavailable");
				throw t.cause = e, t;
			}
			throw e;
		}
		if (e.mode === "private") {
			let t = _o(e.dek, e.mediaId, go.manifest), i = e.manifest.len - 16;
			if (i <= 0 || e.manifest.len > 262160) throw new f("CORRUPT", "Invalid private manifest length");
			r = is({
				key: t,
				ctx: this._context(e),
				kind: "manifest",
				index: 0,
				ciphertext: n,
				plaintextLen: i
			});
		} else r = n;
		let i = hl(r);
		if (gl(i, e), i.mode !== e.mode) throw new f("INVALID", "Manifest mode mismatch");
		return {
			manifest: i,
			plainManifest: r,
			state: n
		};
	}
	async thumbnail(e, t = {}, n) {
		let r = this._resolveDescriptor(e, t);
		this._putDescriptor(r);
		let { manifest: i } = await this._loadManifest(r, { signal: n }), a = i.thumbnail;
		if (!a) return null;
		let { state: o } = await this._fetchRef(a.ref, { signal: n }), s;
		if (r.mode === "private") {
			if ((s = is({
				key: _o(r.dek, r.mediaId, go.thumbnail),
				ctx: this._context(r),
				kind: "thumbnail",
				index: 0,
				ciphertext: o,
				plaintextLen: a.size
			})).length !== a.size) throw new f("CORRUPT", "Thumbnail length mismatch");
		} else if ((s = o).length !== a.size) throw new f("CORRUPT", "Thumbnail length mismatch");
		return {
			bytes: s,
			mime: a.mime,
			width: a.width,
			height: a.height
		};
	}
	async download(e, t = {}, n) {
		let r = this._resolveDescriptor(e, t);
		this._putDescriptor(r);
		let { manifest: i } = await this._loadManifest(r, { signal: n }), a = i.shardCapacity, o = r.mode === "private" ? { data: _o(r.dek, r.mediaId, go.data) } : null, s = this._context(r), c = {
			objects: {},
			reconstructed: [],
			missing: []
		}, l = [], u = 0, d = i.stripes.reduce((e, t) => e + t.k, 0);
		for (let e = 0; e < i.stripes.length; e++) {
			let { k: t, m: d, slots: p } = i.stripes[e], m = /* @__PURE__ */ new Map(), h = async (t) => {
				let o = p[t];
				try {
					let { state: e, source: i } = await this._fetchRef(o.ref, { signal: n });
					if (cc(o.ref, e), !_h(e.subarray(0, 16), o.salt)) throw new f("CORRUPT", "Shard salt mismatch");
					let s = e.subarray(16), l = a + (r.mode === "private" ? 16 : 0);
					if (s.length !== l) throw new f("CORRUPT", "Shard payload length mismatch");
					m.set(t, s), c.objects[dc(o.ref)] = {
						source: i,
						verified: !0
					};
				} catch (n) {
					let r = n instanceof f ? n.code : "INVALID";
					c.missing.push({
						mediaId: hs(i.mediaId),
						stripe: e,
						slot: t,
						code: r
					}), c.objects[dc(o.ref)] = {
						verified: !1,
						code: r
					};
				}
			};
			for (let e = 0; e < t; e++) await h(e);
			for (let e = t; e < t + d && m.size < t; e++) await h(e);
			if (m.size < t) throw new f("INSUFFICIENT_SHARDS", "Too few valid shards in stripe " + e, {
				stripe: e,
				verified: m.size,
				required: t
			});
			let g = m;
			if (m.size < t + d) try {
				g = sl(t, d, m);
			} catch (e) {
				throw e instanceof f ? e : new f("INSUFFICIENT_SHARDS", "Stripe reconstruction failed");
			}
			for (let e = 0; e < t; e++) {
				let t = p[e], n = g.get(e), d;
				if (!m.has(e)) {
					let e = nc(t.salt, n);
					cc(t.ref, e), this._cacheObject(t.ref, e), c.reconstructed.push(dc(t.ref));
				}
				if (r.mode === "private") d = is({
					key: o.data,
					ctx: s,
					kind: "data",
					index: u + e,
					ciphertext: n,
					plaintextLen: a
				});
				else {
					if (n.length !== a) throw new f("CORRUPT", "Data shard length mismatch");
					d = n;
				}
				let h = (u + e) * a, _ = Math.min(a, i.originalSize - h);
				if (_ < 0) throw new f("CORRUPT", "Manifest size exceeds data");
				l.push(d.subarray(0, _));
			}
			u += t;
		}
		if (u !== d) throw new f("CORRUPT", "Data shard count mismatch");
		let p = new Uint8Array(i.originalSize), m = 0;
		for (let e of l) {
			if (m + e.length > p.length) throw new f("CORRUPT", "Reconstructed file exceeds expected size");
			p.set(e, m), m += e.length;
		}
		if (m !== i.originalSize) throw new f("CORRUPT", "Reconstructed file size mismatch");
		if (!ch(po(p), i.fileHash)) throw new f("CORRUPT", "Whole-file hash mismatch");
		return {
			bytes: p,
			manifest: i,
			descriptor: r,
			evidence: c
		};
	}
	_pinId(e) {
		return "pin:" + (e instanceof Uint8Array ? hs(e) : String(e));
	}
	_readPin(e) {
		let t = this._json(this._pinId(e));
		if (!t) return null;
		if (t.sealed) try {
			return JSON.parse(oh.decode(this._open(ec(t.sealed))));
		} catch {
			return null;
		}
		return t;
	}
	_writePin(e, t) {
		let n = hs(e instanceof Uint8Array ? e : ec(String(e))), r = JSON.stringify(t);
		t.descriptor?.mode === "private" && this.store.persistent ? this._putJson("pin:" + n, { sealed: _s(this._seal(ah.encode(r))) }) : this._putJson("pin:" + n, JSON.parse(r));
	}
	async pin(e, t = {}) {
		let n = this._resolveDescriptor(e, { requireContext: !1 });
		this._putDescriptor(n);
		let { manifest: r } = await this._loadManifest(n), i = [n.manifest, ...r.thumbnail ? [r.thumbnail.ref] : []];
		for (let e of r.stripes) for (let t of e.slots) i.push(t.ref);
		let a = Number.isFinite(t.retentionDays) ? Math.max(0, t.retentionDays) : this.limits.senderRetentionDays, o = {
			v: 1,
			mediaId: _s(n.mediaId),
			descriptor: uh(n),
			objectKeys: i.map(dc),
			pinnedAt: this.now(),
			retentionUntil: this.now() + a * 864e5,
			policy: {
				retentionDays: a,
				pin: !0
			}
		};
		this._writePin(n.mediaId, o);
		for (let e of i) {
			let t = this._json("meta:" + dc(e));
			t && (t.pinned = !0, this._putJson("meta:" + dc(e), t));
		}
		return {
			mediaId: o.mediaId,
			pinned: !0,
			retentionUntil: o.retentionUntil,
			objectCount: i.length
		};
	}
	async unpin(e) {
		let t;
		return t = e instanceof Uint8Array ? hs(e) : /^[0-9a-fA-F]{64}$/.test(String(e)) ? String(e).toLowerCase() : hs(ec(String(e))), this._delete("pin:" + t), {
			mediaId: _s(ms(t)),
			pinned: !1
		};
	}
	async clearUnpinnedCache() {
		let e = this._pinnedKeys(), t = 0, n = 0;
		for (let r of this.store.list ? this.store.list("obj:") : []) {
			let i = r.slice(4);
			if (e.has(i)) continue;
			let a = this._get(r);
			n += a?.length || 0, this._delete(r), this._delete("meta:" + i), t++;
		}
		return {
			removed: t,
			bytes: n
		};
	}
	async getStatus(e) {
		let t;
		if (e instanceof Uint8Array) t = hs(e);
		else if (/^[0-9a-fA-F]{64}$/.test(String(e))) t = String(e).toLowerCase();
		else try {
			t = hs(ec(String(e)));
		} catch {
			t = String(e);
		}
		let n = null;
		for (let e of this._allJobs()) (e.jobId === t || e.descriptor?.mediaId?.length === 32 && hs(e.descriptor.mediaId) === t) && (n = e);
		let r = null;
		try {
			r = this._readPin(t);
		} catch {}
		return !r && /^[0-9a-f]{64}$/.test(t) && (r = null), {
			mediaId: t,
			phase: n?.phase || (r ? "RETAINED" : "UNKNOWN"),
			pinned: !!r,
			retentionUntil: r?.retentionUntil || null,
			lastError: n?.lastError || null,
			objects: n?.objects?.length || (r?.objectKeys?.length ?? 0)
		};
	}
	async probe(e, t = {}) {
		let n = this._resolveDescriptor(e, {
			requireContext: !1,
			...t
		}), r, i, a = t.budgetBytes ?? this.limits.probeDailyBytes, o = 0, s = [];
		try {
			let e = await this._fetchRef(n.manifest, { signal: t.signal });
			e.state, o += e.state.length, s.push({
				ref: dc(n.manifest),
				role: "manifest",
				level: e.source === "cache" ? "LOCAL_VERIFIED" : "FETCH_VERIFIED"
			}), i = e.source === "cache" ? "LOCAL_VERIFIED" : "FETCH_VERIFIED", r = hl(n.mode === "private" ? is({
				key: _o(n.dek, n.mediaId, go.manifest),
				ctx: this._context(n),
				kind: "manifest",
				index: 0,
				ciphertext: e.state,
				plaintextLen: n.manifest.len - 16
			}) : e.state), gl(r, n);
		} catch (e) {
			let t = e instanceof f ? e.code : "INVALID";
			return {
				mediaId: _s(n.mediaId),
				scope: "current observed sources",
				manifestAvailable: !1,
				keyAvailable: n.mode === "public" || !!n.dek,
				status: "MANIFEST_UNAVAILABLE",
				error: t,
				checkedAt: this.now(),
				budgetUsed: o,
				observations: s
			};
		}
		let c = [n.manifest];
		r.thumbnail && c.push(r.thumbnail.ref);
		for (let e of r.stripes) for (let t of e.slots) c.push(t.ref);
		let l = /* @__PURE__ */ new Set(), u = [];
		for (let e of c) {
			let t = dc(e);
			l.has(t) || (l.add(t), u.push(e));
		}
		let d = [];
		for (let e of u) {
			let r = dc(e);
			if (r === dc(n.manifest)) d.push({
				key: r,
				verified: !0,
				level: i,
				source: i === "LOCAL_VERIFIED" ? "cache" : "network"
			});
			else {
				if (t.signal?.aborted) throw new f("CANCELLED", "Probe cancelled");
				if (this._cachedObject(e)) d.push({
					key: r,
					verified: !0,
					level: "LOCAL_VERIFIED",
					source: "cache"
				});
				else if (o + e.len > a) d.push({
					key: r,
					verified: !1,
					level: "UNKNOWN",
					reason: "BUDGET"
				});
				else try {
					let n = await this.transport.get(e, t.signal);
					cc(e, n.state), this._cacheObject(e, n.state), o += n.state.length, d.push({
						key: r,
						verified: !0,
						level: "FETCH_VERIFIED",
						source: "network"
					});
				} catch (e) {
					d.push({
						key: r,
						verified: !1,
						level: "UNKNOWN",
						reason: e?.code || "INVALID"
					});
				}
			}
		}
		let p = new Map(d.map((e) => [e.key, e])), m = !0, h = !1, g = !1, _ = [];
		for (let e = 0; e < r.stripes.length; e++) {
			let t = r.stripes[e], n = 0, i = 0;
			for (let e of t.slots) {
				let t = p.get(dc(e.ref));
				t?.verified ? n++ : (i++, t?.reason !== "BUDGET" && (m = !1), t?.reason === "BUDGET" && (m = !1));
			}
			let a = n >= t.k ? i ? "DEGRADED" : "OK" : "UNRECOVERABLE_OBSERVED";
			a === "DEGRADED" && (h = !0), a === "UNRECOVERABLE_OBSERVED" && (g = !0), _.push({
				stripe: e,
				k: t.k,
				m: t.m,
				verified: n,
				recoverable: n >= t.k,
				status: a
			});
		}
		let v = r.thumbnail ? p.get(dc(r.thumbnail.ref)) : null;
		r.thumbnail && !v?.verified && (h = !0);
		let y = g ? "UNRECOVERABLE_OBSERVED" : m ? "VERIFIED" : h ? "DEGRADED" : "UNKNOWN";
		return {
			mediaId: _s(n.mediaId),
			scope: "current observed sources",
			manifestAvailable: !0,
			keyAvailable: n.mode === "public" || !!n.dek,
			status: y,
			stripes: _,
			objects: d,
			thumbnail: r.thumbnail ? {
				verified: !!v?.verified,
				level: v?.level || "UNKNOWN"
			} : null,
			checkedAt: this.now(),
			budgetUsed: o
		};
	}
	async repair(e, t = {}) {
		let n = this._resolveDescriptor(e, {
			requireContext: !1,
			...t
		}), r = t.signal, i = t.budgetBytes ?? this.limits.repairDailyBytes, a = 0, o, s;
		try {
			o = (await this._fetchRef(n.manifest, {
				signal: r,
				cache: !0
			})).state, s = hl(n.mode === "private" ? is({
				key: _o(n.dek, n.mediaId, go.manifest),
				ctx: this._context(n),
				kind: "manifest",
				index: 0,
				ciphertext: o,
				plaintextLen: n.manifest.len - 16
			}) : o), gl(s, n);
		} catch {
			return {
				mediaId: _s(n.mediaId),
				repaired: [],
				unrecoverable: ["manifest-metadata"],
				status: "UNRECOVERABLE_OBSERVED",
				scope: "current observed sources"
			};
		}
		let c = [], l = [], u = async (e) => {
			try {
				let t = await this.transport.get(e, r);
				return cc(e, t.state), t.state;
			} catch (e) {
				if (e instanceof f && e.code === "CANCELLED") throw e;
				return null;
			}
		}, d = async (e, t) => {
			if (cc(e, t), a + t.length > i) throw new f("QUOTA", "Repair budget exceeded");
			await this.transport.putImmutable(e, ic(e.kind, t), t, r);
			let n = await this.transport.get(e, r);
			if (cc(e, n.state), !_h(n.state, t)) throw new f("CORRUPT", "Repair readback mismatch");
			a += t.length, this._cacheObject(e, t), c.push(dc(e));
		};
		for (let e = 0; e < s.stripes.length; e++) {
			let t = s.stripes[e], n = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Set();
			for (let e = 0; e < t.k + t.m; e++) {
				let i = t.slots[e], o = this._cachedObject(i.ref);
				if (o) try {
					_h(o.subarray(0, 16), i.salt) || (o = null);
				} catch {
					o = null;
				}
				let s = await u(i.ref);
				s && r.add(e), s && !_h(s.subarray(0, 16), i.salt) && r.delete(e);
				let c = o || (s && _h(s.subarray(0, 16), i.salt) ? s : null);
				if (c) try {
					cc(i.ref, c), n.set(e, c.subarray(16)), o || (this._cacheObject(i.ref, c), a += c.length);
				} catch {}
			}
			if (n.size < t.k) {
				l.push(e);
				continue;
			}
			let i = n;
			if (n.size < t.k + t.m) try {
				i = sl(t.k, t.m, n);
			} catch {
				l.push(e);
				continue;
			}
			for (let a = 0; a < t.k + t.m; a++) {
				if (r.has(a)) continue;
				let o = t.slots[a], s = n.has(a) ? n.get(a) : i.get(a), c = nc(o.salt, s);
				if (!_h(po(c), o.ref.hash) || c.length !== o.ref.len) {
					l.push(e);
					break;
				}
				try {
					await d(o.ref, c);
				} catch (t) {
					if (t instanceof f && t.code === "CANCELLED") throw t;
					l.push(e);
					break;
				}
			}
		}
		for (let [e, t, r] of [[
			"manifest",
			n.manifest,
			o
		], ...s.thumbnail ? [[
			"thumbnail",
			s.thumbnail.ref,
			this._cachedObject(s.thumbnail.ref)
		]] : []]) if (!r) l.push(e);
		else if (!await u(t)) try {
			await d(t, r);
		} catch (t) {
			if (t instanceof f && t.code === "CANCELLED") throw t;
			l.push(e);
		}
		let p = l.length ? c.length ? "DEGRADED" : "UNRECOVERABLE_OBSERVED" : "VERIFIED";
		return {
			mediaId: _s(n.mediaId),
			repaired: c,
			unrecoverable: l,
			status: p,
			scope: "current observed sources",
			budgetUsed: a
		};
	}
	async repairFromCatalog(e, t = this.transport, { signal: n } = {}) {
		if (!e || e.v !== 1 || !Array.isArray(e.stripes)) throw new f("INVALID", "Invalid repair catalog");
		if (e.stripes.length > 100) throw new f("INVALID", "Too many catalog stripes");
		let r = [], i = [];
		for (let a = 0; a < e.stripes.length; a++) {
			let o = e.stripes[a];
			if (!Number.isInteger(o.k) || !Number.isInteger(o.m) || o.k < 1 || o.k > 8 || o.m < 0 || o.m > 2 || o.m > o.k || !Array.isArray(o.slots) || o.slots.length !== o.k + o.m) throw new f("INVALID", "Invalid catalog stripe");
			let s = /* @__PURE__ */ new Map();
			for (let e = 0; e < o.slots.length; e++) {
				let r = o.slots[e], i;
				i = r.ref && typeof r.ref == "object" && typeof r.ref.code == "string" ? sc({
					code: ec(r.ref.code),
					key: ec(r.ref.key),
					kind: r.ref.kind,
					len: r.ref.len,
					hash: ec(r.ref.hash)
				}) : sc(r.ref);
				let a = typeof r.salt == "string" ? ec(r.salt) : r.salt;
				if (!(a instanceof Uint8Array) || a.length !== 16) throw new f("INVALID", "Invalid catalog slot");
				try {
					let r = await t.get(i, n);
					if (cc(i, r.state), !_h(r.state.subarray(0, 16), a)) continue;
					s.set(e, r.state.subarray(16));
				} catch {}
			}
			if (s.size < o.k) {
				i.push(a);
				continue;
			}
			let c = s;
			s.size < o.k + o.m && (c = sl(o.k, o.m, s));
			let l = !1;
			for (let e = 0; e < o.k + o.m; e++) {
				if (s.has(e)) continue;
				let i = o.slots[e], a = typeof i.salt == "string" ? ec(i.salt) : i.salt, u;
				u = i.ref && typeof i.ref == "object" && typeof i.ref.code == "string" ? sc({
					code: ec(i.ref.code),
					key: ec(i.ref.key),
					kind: i.ref.kind,
					len: i.ref.len,
					hash: ec(i.ref.hash)
				}) : sc(i.ref);
				let d = nc(a, c.get(e));
				cc(u, d);
				try {
					await t.putImmutable(u, ic(u.kind, d), d, n), await t.get(u, n), r.push(dc(u));
				} catch {
					l = !0;
				}
			}
			l && i.push(a);
		}
		return {
			repaired: r,
			unrecoverable: i,
			status: i.length ? "DEGRADED" : "VERIFIED"
		};
	}
	exportBundle(e, t = {}) {
		let n = e instanceof Uint8Array ? hs(e) : String(e), r = this._getDescriptor(n) || (t.record ? this._resolveDescriptor(t.record, { requireContext: !1 }) : null), i = [];
		if (r) {
			i.push(r.manifest);
			let e = this._cachedObject(r.manifest);
			if (e) try {
				let t = hl(r.mode === "private" ? is({
					key: _o(r.dek, r.mediaId, go.manifest),
					ctx: this._context(r),
					kind: "manifest",
					index: 0,
					ciphertext: e,
					plaintextLen: r.manifest.len - 16
				}) : e);
				t.thumbnail && i.push(t.thumbnail.ref);
				for (let e of t.stripes) for (let t of e.slots) i.push(t.ref);
			} catch {
				throw new f("CORRUPT", "Cannot read manifest for export");
			}
		}
		let a = [], o = [];
		for (let e of i) {
			let t = this._cachedObject(e);
			t ? a.push({
				...fh(e),
				state: _s(t)
			}) : o.push(dc(e));
		}
		let s = {
			v: 1,
			code: ss,
			createdAt: this.now(),
			items: a,
			...t.includePublicDescriptor && r && r.mode === "public" ? { descriptor: _s(ah.encode(JSON.stringify(uh(r)))) } : {}
		};
		return {
			bytes: ah.encode(JSON.stringify(s)),
			json: s,
			missing: o
		};
	}
	importBundle(e) {
		let t = e instanceof Uint8Array ? e : ah.encode(String(e)), n;
		if (t.length > 629145600) throw new f("TOO_LARGE", "Backup exceeds size limit");
		try {
			n = JSON.parse(oh.decode(t));
		} catch {
			throw new f("CORRUPT", "Backup is not valid JSON");
		}
		if (!n || n.v !== 1 || n.code !== "0ec077312ec9305646932a55485299c5b26efa7c966ff2d29779eacd6d276f7b" || !Array.isArray(n.items)) throw new f("UNSUPPORTED", "Unsupported backup format");
		let r = [
			"code",
			"createdAt",
			"descriptor",
			"items",
			"v"
		];
		if (Object.keys(n).some((e) => !r.includes(e))) throw new f("INVALID", "Unexpected backup fields");
		if (n.items.length > 1e3) throw new f("TOO_LARGE", "Too many backup items");
		let i = 0, a = 0;
		for (let e of n.items) {
			if (!e || typeof e != "object") throw new f("INVALID", "Invalid backup item");
			if (Object.keys(e).sort().join(",") !== "code,hash,key,kind,len,state") throw new f("INVALID", "Unexpected backup item fields");
			let t = sc({
				code: ec(e.code),
				key: ec(e.key),
				kind: e.kind,
				len: e.len,
				hash: ec(e.hash)
			});
			if (!ch(t.code, cs)) throw new f("UNSUPPORTED", "Unapproved backup code");
			let n = ec(e.state);
			if (cc(t, n), (a += n.length) > 536870912) throw new f("TOO_LARGE", "Backup state exceeds limit");
			this._cacheObject(t, n), i++;
		}
		return {
			imported: i,
			bytes: a
		};
	}
	async describe(e, t = {}) {
		let n = this._resolveDescriptor(e, {
			requireContext: !1,
			...t
		});
		try {
			let { manifest: e } = await this._loadManifest(n);
			return {
				descriptor: n,
				manifest: {
					...e,
					mediaId: _s(e.mediaId),
					fileHash: _s(e.fileHash)
				},
				reference: eu(n)
			};
		} catch (e) {
			return {
				descriptor: n,
				manifest: null,
				error: e?.code || "INVALID",
				reference: eu(n)
			};
		}
	}
};
function _h(e, t) {
	if (!e || !t || e.length !== t.length) return !1;
	for (let n = 0; n < e.length; n++) if (e[n] !== t[n]) return !1;
	return !0;
}
// ../../node_modules/.pnpm/@noble+curves@2.5.2/node_modules/@noble/curves/utils.js
function eg(e, t, n = () => {}) {
	if (!Array.isArray(e)) throw TypeError(`"${t}" expected array, got type=${typeof e}`);
	for (let r = 0; r < e.length; r++) n(e[r], `${t}[${r}]`);
	return e;
}
var tg = (e, t, n) => x(e, t, n), ng = v;
function rg(e, t = "object") {
	if (typeof e != "object" || !e || Array.isArray(e) || ArrayBuffer.isView(e) || Object.prototype.toString.call(e) !== "[object Object]") throw TypeError(t === "object" ? "expected valid options object" : `"${t}" expected object, got type=${typeof e}`);
	return e;
}
var ig = (e, t) => Object.prototype.hasOwnProperty.call(e, t);
function ag(e, t) {
	if (ig(e, t)) return e[t];
	if (t in e) {
		for (let n = Object.getPrototypeOf(e); n !== null; n = Object.getPrototypeOf(n)) if (ig(n, t)) {
			if (n === Object.prototype) return;
			throw TypeError(`param "${String(t)}" is invalid: expected own property`);
		}
	}
}
function og(e, t) {
	if (typeof e != "function") throw TypeError(`"${t}" is invalid: expected function, got ${typeof e}`);
	return e;
}
var sg = le, cg = (...e) => fe(...e), lg = h, ug = (e) => tt(e), dg = /* @__PURE__ */ BigInt(0), fg = /* @__PURE__ */ BigInt(1), pg = (e) => e ? `"${e}" ` : "";
function mg(e, t = "") {
	if (typeof e != "boolean") throw TypeError(pg(t) + "expected boolean, got type=" + typeof e);
	return e;
}
function hg(e, t = "") {
	if (typeof e != "number") {
		let n = t && `"${t}" `;
		throw TypeError(n + "expected number, got type=" + typeof e);
	}
	if (!Number.isSafeInteger(e)) {
		let n = t && `"${t}" `;
		throw RangeError(n + "expected safe integer, got " + e);
	}
}
function gg(e) {
	if (typeof e != "string") throw TypeError("hex string expected, got " + typeof e);
	return e === "" ? dg : BigInt("0x" + e);
}
function _g(e) {
	return gg(le(e));
}
function e_(e) {
	return gg(le(r_(x(e)).reverse()));
}
function t_(e, t) {
	if (v(t), t === 0) throw Error("zero output length is invalid");
	e = function(e) {
		if (typeof e == "bigint") {
			if (!i_(e)) throw RangeError("positive bigint expected, got " + e);
		} else ng(e);
		return e;
	}(e);
	let n = t * 2, r = e.toString(16);
	if (r.length > n) throw RangeError("number is too large");
	return de(r.padStart(n, "0"));
}
function n_(e, t) {
	return t_(e, t).reverse();
}
function r_(e) {
	return Uint8Array.from(tg(e));
}
function i_(e) {
	return typeof e == "bigint" && dg <= e;
}
function a_(e, t, n) {
	return i_(e) && i_(t) && i_(n) && t <= e && e < n;
}
function o_(e, t, n, r) {
	if (!a_(t, n, r)) throw RangeError("expected valid " + e + ": " + n + " <= n < " + r + ", got " + t);
}
function s_(e, t = {}, n = {}, r = "object") {
	rg(e, r), rg(t, "fields"), rg(n, "optFields");
	let i = (t, n) => Object.entries(t).forEach(([t, i]) => function(t, n, i) {
		let a = r === "object" ? `param "${String(t)}"` : `"${r}.${String(t)}"`, o;
		if (!i && n === "function") o = e[t];
		else try {
			o = ag(e, t);
		} catch {
			throw TypeError(`${a} is invalid: expected own property`);
		}
		if (i && o === void 0) return;
		let s = typeof o;
		if (s !== n || o === null) throw TypeError(`${a} is invalid: expected ${n}, got ${s}`);
	}(t, i, n));
	i(t, !1), i(n, !0);
}
// ../../node_modules/.pnpm/@noble+curves@2.5.2/node_modules/@noble/curves/abstract/modular.js
var c_ = /* @__PURE__ */ BigInt(0), l_ = /* @__PURE__ */ BigInt(1), u_ = /* @__PURE__ */ BigInt(2), d_ = /* @__PURE__ */ BigInt(3), f_ = /* @__PURE__ */ BigInt(4), p_ = /* @__PURE__ */ BigInt(5), m_ = /* @__PURE__ */ BigInt(7), h_ = /* @__PURE__ */ BigInt(8), g_ = /* @__PURE__ */ BigInt(9), __ = /* @__PURE__ */ BigInt(15), e1 = /* @__PURE__ */ BigInt(16), t1 = /* @__PURE__ */ BigInt("0x10000000000000000");
function n1(e, t) {
	if (t <= c_) throw Error("mod: expected positive modulus, got " + t);
	let n = e % t;
	return n >= c_ ? n : t + n;
}
function r1(e, t, n) {
	if (n <= l_) throw Error("pow2: expected modulus > 1, got " + n);
	if (t < c_) throw Error("pow2: expected non-negative exponent, got " + t);
	let r = e;
	for (; t-- > c_;) r *= r, r %= n;
	return r;
}
function i1(e, t) {
	if (e === c_) throw Error("invert: expected non-zero number");
	if (t <= l_) throw Error("invert: expected modulus > 1, got " + t);
	let n = n1(e, t), r = t, i = c_, a = l_;
	for (; n !== c_;) {
		let e = r / n, t = r - n * e, o = i - a * e;
		r = n, n = t, i = a, a = o;
	}
	if (r !== l_) throw Error("invert: does not exist");
	return n1(i, t);
}
function a1(e, t, n) {
	if (!e.eql(e.sqr(t), n)) throw Error("Cannot find square root");
}
function o1(e, t) {
	if ((e & l_) === c_) throw Error(t + ": expected odd modulus, got " + e);
}
function s1(e, t) {
	let n = (e.ORDER + l_) / f_, r = e.pow(t, n);
	return a1(e, r, t), r;
}
function c1(e, t) {
	let n = (e.ORDER - p_) / h_, r = e.mul(t, u_), i = e.pow(r, n), a = e.mul(t, i), o = e.mul(e.mul(a, u_), i), s = e.mul(a, e.sub(o, e.ONE));
	return a1(e, s, t), s;
}
function l1(e) {
	if (e < d_) throw Error("sqrt is not defined for small field");
	o1(e, "tonelliShanks");
	let t = e - l_, n = 0;
	for (; t % u_ === c_;) t /= u_, n++;
	let r = u_, i = g1(e);
	for (; p1(i, r) === 1;) if (r++ > 1e3) throw Error("Cannot find square root: probably non-prime P");
	if (n === 1) return s1;
	let a = i.pow(r, t), o = (t + l_) / u_;
	return function(e, r) {
		if (e.is0(r)) return r;
		if (p1(e, r) !== 1) throw Error("Cannot find square root");
		let i = n, s = e.mul(e.ONE, a), c = e.pow(r, t), l = e.pow(r, o);
		for (; !e.eql(c, e.ONE);) {
			if (e.is0(c)) throw Error("Cannot find square root: probably non-prime P");
			let t = 1, n = e.sqr(c);
			for (; !e.eql(n, e.ONE);) if (t++, n = e.sqr(n), t === i) throw Error("Cannot find square root");
			let r = l_ << BigInt(i - t - 1), a = e.pow(s, r);
			i = t, s = e.sqr(a), c = e.mul(c, s), l = e.mul(l, a);
		}
		return l;
	};
}
var u1 = [
	"create",
	"isValid",
	"is0",
	"neg",
	"inv",
	"sqrt",
	"sqr",
	"eql",
	"add",
	"sub",
	"mul",
	"pow",
	"div",
	"addN",
	"subN",
	"mulN",
	"sqrN"
];
function d1(e) {
	if (rg(e, "field"), typeof e.ORDER != "bigint") throw TypeError("param \"ORDER\" is invalid: expected bigint, got " + typeof e.ORDER);
	hg(e.BYTES, "BYTES"), hg(e.BITS, "BITS");
	for (let t of u1) og(e[t], "field." + t);
	if (e.BYTES < 1 || e.BITS < 1) throw Error("invalid field: expected BYTES/BITS > 0");
	if (e.ORDER <= l_) throw Error("invalid field: expected ORDER > 1, got " + e.ORDER);
	return e;
}
function f1(e, t, n = !1) {
	d1(e), eg(t, "nums"), mg(n, "passZero");
	let r = e, i = Array(t.length).fill(n ? r.ZERO : void 0), a = t.reduce((e, t, n) => r.is0(t) ? e : (i[n] = e, r.mul(e, t)), r.ONE), o = r.inv(a);
	return t.reduceRight((e, t, n) => r.is0(t) ? e : (i[n] = r.mul(e, i[n]), r.mul(e, t)), o), i;
}
function p1(e, t) {
	d1(e), o1(e.ORDER, "FpLegendre");
	let n = (e.ORDER - l_) / u_, r = e.pow(t, n), i = e.eql(r, e.ONE), a = e.eql(r, e.ZERO), o = e.eql(r, e.neg(e.ONE));
	if (!i && !a && !o) throw Error("invalid Legendre symbol result");
	return i ? 1 : a ? 0 : -1;
}
var m1 = /* @__PURE__ */ new WeakMap(), h1 = class {
	ORDER;
	BITS;
	BYTES;
	isLE;
	ZERO = c_;
	ONE = l_;
	_lengths;
	_mod;
	constructor(e, t = {}) {
		if (e <= l_) throw Error("invalid field: expected ORDER > 1, got " + e);
		let n;
		this.isLE = !1, s_(t, {}, {
			BITS: "number",
			sqrt: "function",
			isLE: "boolean",
			allowedLengths: "object",
			modFromBytes: "boolean"
		});
		let r = ag(t, "BITS"), i = ag(t, "sqrt"), a = ag(t, "isLE"), o = ag(t, "allowedLengths"), s = ag(t, "modFromBytes");
		typeof r == "number" && (n = r), typeof i == "function" && Object.defineProperty(this, "sqrt", {
			value: i,
			enumerable: !0
		}), typeof a == "boolean" && (this.isLE = a), o && (this._lengths = Object.freeze(o.slice())), typeof s == "boolean" && (this._mod = s);
		let { nBitLength: c, nByteLength: l } = function(e, t) {
			if (t !== void 0 && ng(t), e <= c_) throw Error("invalid n length: expected positive n, got " + e);
			if (t !== void 0 && t < 1) throw Error("invalid n length: expected positive bit length, got " + t);
			let n = function(e) {
				if (e < dg) throw Error("expected non-negative bigint, got " + e);
				return e === dg ? 0 : e.toString(2).length;
			}(e);
			if (t !== void 0 && t < n) throw Error(`invalid n length: expected nBitLength (${t}) >= bitLen(n) (${n})`);
			let r = t === void 0 ? n : t;
			return {
				nBitLength: r,
				nByteLength: Math.ceil(r / 8)
			};
		}(e, n);
		if (l > 2048) throw Error("invalid field: expected ORDER of <= 2048 bytes");
		this.ORDER = e, this.BITS = c, this.BYTES = l, Object.freeze(this);
	}
	create(e) {
		return n1(e, this.ORDER);
	}
	isValid(e) {
		if (typeof e != "bigint") throw TypeError("invalid field element: expected bigint, got " + typeof e);
		return c_ <= e && e < this.ORDER;
	}
	is0(e) {
		return e === c_;
	}
	isValidNot0(e) {
		return !this.is0(e) && this.isValid(e);
	}
	isOdd(e) {
		return (e & l_) === l_;
	}
	neg(e) {
		return n1(-e, this.ORDER);
	}
	eql(e, t) {
		return e === t;
	}
	sqr(e) {
		return n1(e * e, this.ORDER);
	}
	add(e, t) {
		return n1(e + t, this.ORDER);
	}
	sub(e, t) {
		return n1(e - t, this.ORDER);
	}
	mul(e, t) {
		return n1(e * t, this.ORDER);
	}
	pow(e, t) {
		return function(e, t, n) {
			if (n <= l_) throw Error("pow: expected modulus > 1, got " + n);
			if (typeof t != "bigint") throw TypeError("invalid exponent: expected bigint, got " + typeof t);
			if (t < c_) throw Error("invalid exponent, negatives unsupported");
			if (t === c_) return l_;
			if (t === l_) return e;
			let r = e % n;
			if (r < c_ && (r += n), t < t1) {
				let e = l_;
				for (; t > c_;) t & l_ && (e = e * r % n), r = r * r % n, t >>= l_;
				return e;
			}
			let i = [];
			for (; t > c_;) i.push(Number(t & __)), t >>= f_;
			let a = Array(16);
			a[0] = l_, a[1] = r;
			for (let e = 2; e < 16; e++) a[e] = a[e - 1] * r % n;
			let o = a[i[i.length - 1]];
			for (let e = i.length - 2; e >= 0; e--) {
				o = o * o % n, o = o * o % n, o = o * o % n, o = o * o % n;
				let t = i[e];
				t !== 0 && (o = o * a[t] % n);
			}
			return o;
		}(e, t, this.ORDER);
	}
	div(e, t) {
		return n1(e * i1(t, this.ORDER), this.ORDER);
	}
	sqrN(e) {
		return e * e;
	}
	addN(e, t) {
		return e + t;
	}
	subN(e, t) {
		return e - t;
	}
	mulN(e, t) {
		return e * t;
	}
	inv(e) {
		return i1(e, this.ORDER);
	}
	sqrt(e) {
		var t;
		let n = m1.get(this);
		return n || m1.set(this, n = (t = this.ORDER, o1(t, "Fp.sqrt"), t % f_ === d_ ? s1 : t % h_ === p_ ? c1 : t % e1 === g_ ? function(e) {
			let t = g1(e), n = l1(e), r = n(t, t.neg(t.ONE)), i = n(t, r), a = n(t, t.neg(r)), o = (e + m_) / e1;
			return ((e, t) => {
				let n = e.pow(t, o), s = e.mul(n, r), c = e.mul(n, i), l = e.mul(n, a), u = e.eql(e.sqr(s), t), d = e.eql(e.sqr(c), t);
				n = e.cmov(n, s, u), s = e.cmov(l, c, d);
				let f = e.eql(e.sqr(s), t), p = e.cmov(n, s, f);
				return a1(e, p, t), p;
			});
		}(t) : l1(t))), n(this, e);
	}
	toBytes(e) {
		return this.isLE ? n_(e, this.BYTES) : t_(e, this.BYTES);
	}
	fromBytes(e, t = !1) {
		tg(e), mg(t, "skipValidation");
		let { _lengths: n, BYTES: r, isLE: i, ORDER: a, _mod: o } = this;
		if (n) {
			if (e.length < 1 || !n.includes(e.length) || e.length > r) throw Error("Field.fromBytes: expected " + n + " bytes, got " + e.length);
			let t = new Uint8Array(r);
			t.set(e, i ? 0 : t.length - e.length), e = t;
		}
		if (e.length !== r) throw Error("Field.fromBytes: expected " + r + " bytes, got " + e.length);
		let s = i ? e_(e) : _g(e);
		if (o && (s = n1(s, a)), !t && !this.isValid(s)) throw Error("invalid field element: outside of range 0..ORDER");
		return s;
	}
	invertBatch(e) {
		return f1(this, e, !0);
	}
	cmov(e, t, n) {
		return mg(n, "condition"), n ? t : e;
	}
};
function g1(e, t = {}) {
	return Object.freeze(h1.prototype), new h1(e, t);
}
// ../../node_modules/.pnpm/@noble+curves@2.5.2/node_modules/@noble/curves/abstract/curve.js
var _1 = /* @__PURE__ */ BigInt(0), e0 = /* @__PURE__ */ BigInt(1), t0 = /* @__PURE__ */ BigInt(4), n0 = 16, r0 = 128, i0 = 5, a0 = 2 ** 31;
function o0(e) {
	if (typeof e != "function") throw TypeError("\"Point\" expected constructor, got type=" + typeof e);
	og(e.fromAffine, "Point.fromAffine"), og(e.fromBytes, "Point.fromBytes"), og(e.fromHex, "Point.fromHex"), rg(e.BASE, "Point.BASE"), rg(e.ZERO, "Point.ZERO"), d1(e.Fp), d1(e.Fn);
}
function s0(e, t, n = 1) {
	if (ng(e, "windowSize"), e < n || e > t) throw RangeError("invalid window size, expected [" + n + ".." + t + "], got W=" + e);
}
function c0(e, t) {
	eg(e, "points"), e.forEach((e, n) => {
		if (!(e instanceof t)) throw Error("invalid point at index " + n);
	});
}
var l0 = /* @__PURE__ */ new WeakMap();
function u0(e) {
	return l0.get(e) || 1;
}
var d0 = class {
	Point;
	BASE;
	ZERO;
	randomBytes;
	wnafPrecomputes = /* @__PURE__ */ new WeakMap();
	baseCanBeBlinded;
	bits;
	constructor(e, t) {
		o0(e), this.randomBytes = function(e, t) {
			if (e !== void 0) {
				og(e, "randomBytes");
				try {
					let n = e(t);
					if (!lg(n) || n.length !== t) return;
				} catch {
					return;
				}
				return e;
			}
		}(t, n0), this.Point = e, this.BASE = e.BASE, this.ZERO = e.ZERO, this.bits = e.Fn.BITS;
	}
	buildWnafTable(e, t, n) {
		let r = Math.ceil(n / t) + 1, i = 2 ** (t - 1), a = [], o = e;
		for (let e = 0; e < r; e++) {
			let e = o;
			for (let t = 0; t < i; t++) a.push(e), e = e.add(o);
			o = a[a.length - 1].double();
		}
		return {
			W: t,
			bits: n,
			windows: r,
			comp: a
		};
	}
	wnafCachedCT(e, t) {
		let { W: n, windows: r, comp: i } = e, a = 2 ** (n - 1), o = function(e, t, n) {
			let r = 2 ** t, i = r / 2, a = BigInt(r - 1), o = BigInt(t), s = [];
			for (let t = 0; t < n; t++) {
				let t = Number(e & a);
				e >>= o, t > i && (t -= r, e += e0), s.push(t);
			}
			if (e !== _1) throw Error("invalid wnaf");
			return s;
		}(t, n, r), s = this.ZERO, c = this.BASE;
		for (let e = 0; e < r; e++) {
			let t = o[e], n = e * a, r = Math.abs(t) - 1, l = i[n];
			for (let e = 1; e < a; e++) l = e === r ? i[n + e] : l;
			let u = l.negate();
			t === 0 ? c = c.add(i[n]) : s = s.add(t < 0 ? u : l);
		}
		return {
			p: s,
			f: c
		};
	}
	getWnafPrecomputes(e, t, n, r) {
		let i = this.wnafPrecomputes.get(t), a = i?.find((t) => t.W === e && t.bits === n);
		return a || (a = this.buildWnafTable(t, e, n), typeof r == "function" && (a = {
			...a,
			comp: r(a.comp)
		}), i || (i = [], this.wnafPrecomputes.set(t, i)), i.push(a)), a;
	}
	assertPoint(e) {
		if (!(e instanceof this.Point)) throw TypeError("\"point\" expected Point instance, got type=" + typeof e);
	}
	validateMulInput(e, t) {
		if (this.assertPoint(e), !a_(t, e0, this.Point.Fn.ORDER)) throw Error("invalid scalar");
	}
	runCT(e, t, n, r) {
		let i = u0(e);
		return i === 1 ? this.fixedWindowCT(e, t, n) : this.wnafCachedCT(this.getWnafPrecomputes(i, e, n, r), t);
	}
	mulCT(e, t, n) {
		return this.validateMulInput(e, t), this.runCT(e, t, this.bits, n);
	}
	mulCTBlinded(e, t, n) {
		if (this.validateMulInput(e, t), this.randomBytes === void 0) throw Error("randomBytes is required for scalar blinding");
		let r = this.Point.Fn.BITS + r0, i = this.randomBytes(n0);
		if (!lg(i) || i.length !== n0) throw Error("randomBytes returned invalid byte array");
		i[0] = i[0] & 63 | 128;
		let a = t + _g(i) * this.Point.Fn.ORDER;
		return this.runCT(e, a, r, n);
	}
	fixedWindowCT(e, t, n) {
		let r = i0, i = (ng(r, "n"), (fg << BigInt(r)) - fg), a = Array(32);
		a[0] = this.ZERO;
		for (let t = 1; t < 32; t++) a[t] = a[t - 1].add(e);
		let o = Math.ceil(n / r), s = this.ZERO;
		for (let e = o - 1; e >= 0; e--) {
			if (e !== o - 1) for (let e = 0; e < r; e++) s = s.double();
			let n = Number(t >> BigInt(e * r) & i), c = a[0];
			for (let e = 1; e < 32; e++) c = e === n ? a[e] : c;
			s = s.add(c);
		}
		return {
			p: s,
			f: s
		};
	}
	shouldBlind(e, t) {
		return this.randomBytes === void 0 ? !1 : t === e0 || e === this.BASE && (this.baseCanBeBlinded === void 0 && (this.baseCanBeBlinded = this.mulUnsafe(this.BASE, this.Point.Fn.ORDER).is0()), this.baseCanBeBlinded);
	}
	mulSecret(e, t, n, r) {
		return this.shouldBlind(e, n) ? this.mulCTBlinded(e, t, r) : this.mulCT(e, t, r);
	}
	mulUnsafe(e, t, n) {
		if (this.assertPoint(e), !i_(t)) throw Error("invalid scalar");
		let r = u0(e);
		if (r === 1 || t >= this.Point.Fn.ORDER) return f0(this.Point, [e], [t], !0);
		let i = this.getWnafPrecomputes(r, e, this.bits, n);
		return this.wnafCachedCT(i, t).p;
	}
	setWindowSize(e, t) {
		this.assertPoint(e), s0(t, this.bits), function(e, t) {
			let n = e * (4 * t + 128);
			if (n > a0) throw RangeError("invalid window size: table would need ~" + Math.ceil(n / 2 ** 20) + " MiB, max " + a0 / 2 ** 20 + " MiB");
		}((Math.ceil((this.bits + r0) / t) + 1) * 2 ** (t - 1), this.Point.Fp.BYTES), l0.set(e, t), this.wnafPrecomputes.delete(e);
	}
	hasWindowSize(e) {
		return u0(e) !== 1;
	}
};
function f0(e, t, n, r = !1) {
	if (o0(e), c0(t, e), mg(r, "allowOversized"), function(e, t, n) {
		if (!Array.isArray(e)) throw Error("array of scalars expected");
		e.forEach((e, r) => {
			if (!(n === void 0 ? t.isValid(e) : i_(e) && e < n)) throw Error("invalid scalar at index " + r);
		});
	}(n, e.Fn, r ? e.Fn.ORDER ** t0 : void 0), t.length !== n.length) throw Error("arrays of points and scalars must have equal length");
	let i = t.map((e) => function(e, t) {
		let n = e.double(), r = [e];
		for (let e = 1; e < t; e++) r.push(r[e - 1].add(n));
		return r;
	}(e, 4)), a = n.map((e) => function(e, t) {
		let n = BigInt(15), r = [];
		for (; e > _1;) {
			let t = 0;
			e & e0 && ((t = Number(e & n)) >= 8 && (t -= 16), e -= BigInt(t)), r.push(t), e >>= e0;
		}
		return r;
	}(e, 4));
	return function(e, t, n) {
		let r = 0;
		for (let e of n) r = Math.max(r, e.length);
		let i = e;
		for (let e = r - 1; e >= 0; e--) {
			e !== r - 1 && (i = i.double());
			for (let r = 0; r < n.length; r++) {
				let a = n[r][e];
				if (a) {
					let e = t[r][Math.abs(a) - 1 >> 1];
					i = i.add(a < 0 ? e.negate() : e);
				}
			}
		}
		return i;
	}(e.ZERO, i, a);
}
function p0(e, t, n) {
	if (t) {
		if (t.ORDER !== e) throw Error("Field.ORDER must match order: Fp == p, Fn == n");
		return d1(t), t;
	}
	return g1(e, { isLE: n });
}
function m0(e, t, n = {}, r) {
	if (e !== "weierstrass" && e !== "edwards") throw Error("expected curve type \"weierstrass\" or \"edwards\"");
	if (r === void 0 && (r = e === "edwards"), !t || typeof t != "object") throw Error(`expected valid ${e} CURVE object`);
	s_(n);
	let i = e === "weierstrass" ? "b" : "d", a = {};
	for (let e of [
		"p",
		"n",
		"h",
		"Gx",
		"Gy",
		"a",
		i
	]) {
		let n = ag(t, e);
		n !== void 0 && (a[e] = n);
	}
	for (let e of [
		"p",
		"n",
		"h"
	]) {
		let t = a[e];
		if (!(i_(t) && t !== _1)) throw Error(`CURVE.${e} must be positive bigint`);
	}
	let o = p0(a.p, ag(n, "Fp"), r), s = p0(a.n, ag(n, "Fn"), r);
	for (let e of [
		"Gx",
		"Gy",
		"a",
		i
	]) if (!o.isValid(a[e])) throw Error(`CURVE.${e} must be valid field element of CURVE.Fp`);
	return t = Object.freeze({
		...t,
		...a
	}), {
		CURVE: t,
		Fp: o,
		Fn: s
	};
}
function h0(e, t) {
	return function(n) {
		let r = e(n);
		return {
			secretKey: r,
			publicKey: t(r)
		};
	};
}
// ../../node_modules/.pnpm/@noble+curves@2.5.2/node_modules/@noble/curves/abstract/edwards.js
var g0 = /* @__PURE__ */ BigInt(0), _0 = /* @__PURE__ */ BigInt(1), ev = /* @__PURE__ */ BigInt(2), tv = /* @__PURE__ */ BigInt(4), nv = /* @__PURE__ */ BigInt(8);
function rv(e, t, n = {}) {
	if (o0(e), typeof t != "function") throw Error("\"hash\" function param is required");
	let r = t;
	s_(n, {}, {
		adjustScalarBytes: "function",
		randomBytes: "function",
		domain: "function",
		prehash: "function",
		zip215: "boolean",
		mapToCurve: "function",
		toMontgomery: "function",
		toMontgomerySecret: "function"
	});
	let i = ag(n, "prehash"), { BASE: a, Fp: o, Fn: s } = e;
	if (!s.isLE) throw RangeError("eddsa: Fn must be little-endian");
	let c = r.outputLen, l = 2 * o.BYTES;
	if (c !== void 0 && (hg(c, "hash.outputLen"), c !== l)) throw Error(`hash.outputLen must be ${l}, got ${c}`);
	let u = ag(n, "randomBytes") ?? ug, d = ag(n, "toMontgomery"), f = ag(n, "toMontgomerySecret"), p = ag(n, "adjustScalarBytes"), m = p === void 0 ? (e) => e : p, h = ag(n, "domain"), g = h === void 0 ? (e, t, n) => {
		if (mg(n, "phflag"), t.length || n) throw Error("Contexts/pre-hash are not supported");
		return e;
	} : h;
	function _(e) {
		return s.create(e_(e));
	}
	function v(e) {
		let { head: t, prefix: n, scalar: i } = function(e) {
			let t = C.secretKey;
			tg(e, C.secretKey, "secretKey");
			let n = tg(r(e), 2 * t, "hashedSecretKey"), i = m(n.slice(0, t));
			return {
				head: i,
				prefix: n.slice(t, 2 * t),
				scalar: _(i)
			};
		}(e), o = a.multiply(i);
		return {
			head: t,
			prefix: n,
			scalar: i,
			point: o,
			pointBytes: o.toBytes()
		};
	}
	function y(e) {
		return v(e).pointBytes;
	}
	function b(e = Uint8Array.of(), ...t) {
		let n = cg(...t);
		return _(r(g(n, tg(e, void 0, "context"), !!i)));
	}
	let x = { zip215: ag(n, "zip215") }, S = o.BYTES, C = {
		secretKey: S,
		publicKey: S,
		signature: 2 * S,
		seed: S
	};
	function w(e) {
		return e = e === void 0 ? u(C.seed) : e, tg(e, C.seed, "seed");
	}
	let T = {
		getExtendedPublicKey: v,
		randomSecretKey: w,
		isValidSecretKey: function(e) {
			return lg(e) && e.length === C.secretKey;
		},
		isValidPublicKey: function(t, n) {
			n !== void 0 && mg(n, "zip215");
			try {
				return !!e.fromBytes(t, n === void 0 ? x.zip215 : n);
			} catch {
				return !1;
			}
		},
		toMontgomery(t) {
			if (d === void 0) throw Error("Montgomery conversion is not supported for this curve");
			return d(e.fromBytes(t));
		},
		toMontgomerySecret(e) {
			if (f === void 0) throw Error("Montgomery conversion is not supported for this curve");
			return f(e);
		}
	};
	return Object.freeze(C), Object.freeze(T), Object.freeze({
		keygen: h0(w, y),
		getPublicKey: y,
		sign: function(e, t, n = {}) {
			s_(n, {}, {}, "options"), e = r_(tg(e, void 0, "message"));
			let r = ag(n, "context");
			r !== void 0 && (r = r_(tg(r, void 0, "context"))), i && (e = i(e));
			let { prefix: o, scalar: c, pointBytes: l } = v(t), u = b(r, o, e), d = a.multiply(u).toBytes(), f = b(r, d, l, e), p = s.create(u + f * c);
			if (!s.isValid(p)) throw Error("sign failed: invalid s");
			return tg(cg(d, s.toBytes(p)), C.signature, "result");
		},
		verify: function(t, n, r, o = x) {
			s_(o);
			let s = ag(o, "context"), c = ag(o, "zip215"), l = c === void 0 ? !!x.zip215 : c, u = C.signature;
			t = r_(tg(t, u, "signature")), n = tg(n, void 0, "message"), r = r_(tg(r, C.publicKey, "publicKey")), l !== void 0 && mg(l, "zip215"), g(Uint8Array.of(), s === void 0 ? Uint8Array.of() : tg(s, void 0, "context"), !!i), i && (n = i(n));
			let d = u / 2, f = t.subarray(0, d), p = e_(t.subarray(d, u)), m, h, _;
			try {
				m = e.fromBytes(r, l), h = e.fromBytes(f, l), _ = a.multiplyUnsafe(p);
			} catch {
				return !1;
			}
			if (!l && m.isSmallOrder()) return !1;
			let v = b(s, f, r, n);
			return h.add(m.multiplyUnsafe(v)).subtract(_).clearCofactor().is0();
		},
		utils: T,
		Point: e,
		lengths: C
	});
}
// ../../node_modules/.pnpm/@noble+curves@2.5.2/node_modules/@noble/curves/abstract/montgomery.js
var iv = /* @__PURE__ */ BigInt(0), av = /* @__PURE__ */ BigInt(1), ov = /* @__PURE__ */ BigInt(2);
function sv(e, t) {
	return e + t - (t >> av << av);
}
// ../../node_modules/.pnpm/@noble+curves@2.5.2/node_modules/@noble/curves/ed25519.js
var cv = /* @__PURE__ */ BigInt(0), lv = /* @__PURE__ */ BigInt(1), uv = /* @__PURE__ */ BigInt(2), dv = /* @__PURE__ */ BigInt(3), fv = /* @__PURE__ */ BigInt(5), pv = /* @__PURE__ */ BigInt(8), mv = /* @__PURE__ */ BigInt("0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffed"), hv = {
	p: mv,
	n: BigInt("0x1000000000000000000000000000000014def9dea2f79cd65812631a5cf5d3ed"),
	h: pv,
	a: BigInt("0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffec"),
	d: BigInt("0x52036cee2b6ffe738cc740797779e89800700a4d4141d8ab75eb4dca135978a3"),
	Gx: BigInt("0x216936d3cd6e53fec0a4e231fdd6dc5c692cc7609525a7b2c9562d608f25d51a"),
	Gy: BigInt("0x6666666666666666666666666666666666666666666666666666666666666658")
};
function gv(e) {
	let t = BigInt(10), n = BigInt(20), r = BigInt(40), i = BigInt(80), a = mv, o = e * e % a * e % a, s = r1(r1(o, uv, a) * o % a, lv, a) * e % a, c = r1(s, fv, a) * s % a, l = r1(c, t, a) * c % a, u = r1(l, n, a) * l % a, d = r1(u, r, a) * u % a;
	return {
		pow_p_5_8: r1(r1(r1(r1(d, i, a) * d % a, i, a) * d % a, t, a) * c % a, uv, a) * e % a,
		b2: o
	};
}
function _v(e) {
	return e[0] &= 248, e[31] &= 127, e[31] |= 64, e;
}
var ey = /* @__PURE__ */ BigInt("19681161376707505956807079304988542015446066515923890162744021073123829784752"), ty = /* @__PURE__ */ function(e, t = {}) {
	s_(t, {}, { FpFnLE: "boolean" }, "extraOpts");
	let n = m0("edwards", e, t, ag(t, "FpFnLE")), { Fp: r, Fn: i } = n, a = n.CURVE, { h: o } = a;
	if (p1(r, a.a) !== 1) throw Error("edwards: CURVE.a must be a square in Fp for complete addition formulas");
	if (p1(r, a.d) !== -1) throw Error("edwards: CURVE.d must be a non-square in Fp for complete addition formulas");
	s_(t, {}, {
		uvRatio: "function",
		randomBytes: "function"
	});
	let s = ag(t, "randomBytes") ?? ug, c = ag(t, "uvRatio"), l = ev << BigInt(r.BYTES * 8) - _0;
	if (!r.isLE) throw RangeError("edwards: Fp must be little-endian");
	if (r.ORDER >= l >> _0) throw RangeError("edwards: Fp needs a spare top bit for the sign of x, use wider Fp");
	function u(e) {
		if (!r.isOdd) throw Error("Field does not have .isOdd()");
		return r.isOdd(e);
	}
	let d = c === void 0 ? (e, t) => {
		try {
			return {
				isValid: !0,
				value: r.sqrt(r.div(e, t))
			};
		} catch {
			return {
				isValid: !1,
				value: g0
			};
		}
	} : c;
	if (!function(e, t, n, r) {
		let i = e.sqr(n), a = e.sqr(r), o = e.add(e.mul(t.a, i), a), s = e.add(e.ONE, e.mul(t.d, e.mul(i, a)));
		return e.eql(o, s);
	}(r, a, a.Gx, a.Gy)) throw Error("bad curve params: generator point");
	let f = r.eql(a.a, r.neg(r.ONE)) ? (e) => r.neg(e) : r.eql(a.a, r.ONE) ? (e) => e : (e) => r.mul(a.a, e);
	function p(e, t, n = !1) {
		let i = n ? _0 : g0;
		return o_("coordinate " + e, t, i, r.ORDER), t;
	}
	function m(e) {
		if (!(e instanceof h)) throw Error("EdwardsPoint expected");
	}
	class h {
		static BASE = new h(a.Gx, a.Gy, r.ONE, r.mul(a.Gx, a.Gy));
		static ZERO = new h(r.ZERO, r.ONE, r.ONE, r.ZERO);
		static Fp = r;
		static Fn = i;
		X;
		Y;
		Z;
		T;
		constructor(e, t, n, r) {
			this.X = p("x", e), this.Y = p("y", t), this.Z = p("z", n, !0), this.T = p("t", r), Object.freeze(this);
		}
		static CURVE() {
			return a;
		}
		static fromAffine(e) {
			if (e instanceof h) throw Error("extended point not allowed");
			let { x: t, y: n } = e || {};
			return p("x", t), p("y", n), new h(t, n, r.ONE, r.mul(t, n));
		}
		static fromBytes(e, t = !1) {
			let n = r.BYTES, { a: i, d: o } = a;
			e = r_(tg(e, n, "point")), mg(t, "zip215");
			let s = r_(e), c = e[n - 1];
			s[n - 1] = c & -129;
			let f = e_(s);
			o_("point.y", f, g0, t ? l : r.ORDER);
			let p = r.sqr(f), m = r.sub(p, r.ONE), g = r.sub(r.mulN(o, p), i), { isValid: _, value: v } = d(m, g);
			if (!_) throw RangeError("bad point: invalid y coordinate");
			let y = u(v), b = !!(c & 128);
			if (!t && r.is0(v) && b) throw RangeError("bad point: x=0 and x_0=1");
			return b !== y && (v = r.neg(v)), h.fromAffine({
				x: v,
				y: t ? r.create(f) : f
			});
		}
		static fromHex(e, t = !1) {
			return h.fromBytes(((e) => de(e))(e), t);
		}
		get x() {
			return this.toAffine().x;
		}
		get y() {
			return this.toAffine().y;
		}
		precompute(e = 6, t = !0) {
			return mg(t, "isLazy"), _.setWindowSize(this, e), t || this.multiply(ev), this;
		}
		assertValidity() {
			let e = this, { a: t, d: n } = a;
			if (e.is0()) throw RangeError("bad point: ZERO");
			let { X: i, Y: o, Z: s, T: c } = e, l = r.sqr(i), u = r.sqr(o), d = r.sqr(s), f = r.sqr(d), p = r.mul(l, t), m = r.mul(r.add(p, u), d), h = r.add(f, r.mul(n, r.mul(l, u)));
			if (!r.eql(m, h)) throw RangeError("bad point: equation left != right (1)");
			let g = r.mul(i, o), _ = r.mul(s, c);
			if (!r.eql(g, _)) throw RangeError("bad point: equation left != right (2)");
		}
		equals(e) {
			m(e);
			let { X: t, Y: n, Z: i } = this, { X: a, Y: o, Z: s } = e, c = r.mul(t, s), l = r.mul(a, i), u = r.mul(n, s), d = r.mul(o, i);
			return r.eql(c, l) && r.eql(u, d);
		}
		is0() {
			return this.equals(h.ZERO);
		}
		negate() {
			return new h(r.neg(this.X), this.Y, this.Z, r.neg(this.T));
		}
		double() {
			let { X: e, Y: t, Z: n } = this, i = r.sqr(e), a = r.sqr(t), o = r.mul(r.sqr(n), ev), s = f(i), c = r.addN(e, t), l = r.sub(r.subN(r.sqr(c), i), a), u = r.addN(s, a), d = r.subN(u, o), p = r.subN(s, a), m = r.mul(l, d), g = r.mul(u, p), _ = r.mul(l, p), v = r.mul(d, u);
			return new h(m, g, v, _);
		}
		add(e) {
			m(e);
			let { d: t } = a, { X: n, Y: i, Z: o, T: s } = this, { X: c, Y: l, Z: u, T: d } = e, p = r.mul(n, c), g = r.mul(i, l), _ = r.mul(r.mulN(s, t), d), v = r.mul(o, u), y = r.sub(r.subN(r.mulN(r.addN(n, i), r.addN(c, l)), p), g), b = r.subN(v, _), x = r.addN(v, _), S = r.sub(g, f(p)), C = r.mul(y, b), w = r.mul(x, S), T = r.mul(y, S), ee = r.mul(b, x);
			return new h(C, w, ee, T);
		}
		subtract(e) {
			return m(e), this.add(e.negate());
		}
		multiply(e) {
			if (!i.isValidNot0(e)) throw RangeError("invalid scalar: expected 1 <= sc < curve.n");
			let { p: t, f: n } = _.mulSecret(this, e, o, g);
			return g([t, n])[0];
		}
		multiplyUnsafe(e) {
			if (!i.isValid(e)) throw RangeError("invalid scalar: expected 0 <= sc < curve.n");
			return e === g0 ? h.ZERO : this.is0() || e === _0 ? this : _.mulUnsafe(this, e, g);
		}
		isSmallOrder() {
			return this.clearCofactor().is0();
		}
		isTorsionFree() {
			return _.mulUnsafe(this, a.n).is0();
		}
		toAffine(e) {
			let t = this, n = e;
			if (n != null && typeof n != "bigint") throw TypeError("\"invertedZ\" expected bigint, got type=" + typeof n);
			let { X: i, Y: a, Z: o } = t, s = t.is0();
			n ??= s ? r.create(nv) : r.inv(o);
			let c = r.mul(i, n), l = r.mul(a, n), u = r.mul(o, n);
			if (s) return {
				x: r.ZERO,
				y: r.ONE
			};
			if (!r.eql(u, r.ONE)) throw Error("invZ was invalid");
			return {
				x: c,
				y: l
			};
		}
		clearCofactor() {
			return o === _0 ? this : o === ev ? this.double() : o === tv ? this.double().double() : o === nv ? this.double().double().double() : this.multiplyUnsafe(o);
		}
		toBytes() {
			let { x: e, y: t } = this.toAffine(), n = r.toBytes(t);
			return n[n.length - 1] |= u(e) ? 128 : 0, n;
		}
		toHex() {
			return sg(this.toBytes());
		}
		toString() {
			return `<Point ${this.is0() ? "ZERO" : this.toHex()}>`;
		}
	}
	let g = (e) => function(e, t) {
		o0(e), c0(t, e);
		let n = f1(e.Fp, t.map((e) => e.Z));
		return t.map((t, r) => e.fromAffine(t.toAffine(n[r])));
	}(h, e), _ = new d0(h, s);
	return _.bits >= 6 && h.BASE.precompute(6), Object.freeze(h.prototype), Object.freeze(h), h;
}(hv, { uvRatio: function(e, t) {
	let n = mv, r = n1(t * t * t, n), i = gv(e * n1(r * r * t, n)).pow_p_5_8, a = n1(e * r * i, n), o = n1(t * a * a, n), s = a, c = n1(a * ey, n), l = o === e, u = o === n1(-e, n), d = o === n1(-e * ey, n);
	return l && (a = s), (u || d) && (a = c), ((e, t) => (n1(e, t) & l_) === l_)(a, n) && (a = n1(-a, n)), {
		isValid: l || u,
		value: a
	};
} }), ny = ty.Fp;
function ry(e) {
	let { y: t } = e;
	return ny.toBytes(ny.div(lv + t, lv - t));
}
function iy(e) {
	let t = ty.Fp.BYTES;
	return x(e, t), _v(pa(e.subarray(0, t))).slice(0, t);
}
var ay = /* @__PURE__ */ function(e) {
	return rv(ty, pa, Object.assign({
		adjustScalarBytes: _v,
		toMontgomery: ry,
		toMontgomerySecret: iy,
		zip215: !0
	}, e));
}({}), oy = /* @__PURE__ */ (() => {
	let e = mv, t = (t) => {
		let { pow_p_5_8: n, b2: r } = gv(t);
		return n1(r1(n, dv, e) * r, e);
	};
	return function(e) {
		let t = (s_(e, {
			P: "bigint",
			type: "string",
			adjustScalarBytes: "function",
			powPminus2: "function"
		}, {
			randomBytes: "function",
			scalarMultBase: "function"
		}), Object.freeze({
			...e,
			P: e.P,
			type: e.type,
			adjustScalarBytes: e.adjustScalarBytes,
			powPminus2: e.powPminus2,
			randomBytes: ag(e, "randomBytes"),
			scalarMultBase: ag(e, "scalarMultBase")
		})), { P: n, type: r, adjustScalarBytes: i, powPminus2: a, randomBytes: o } = t, s = t.scalarMultBase, c = r === "x25519";
		if (!c && r !== "x448") throw Error("invalid type");
		let l = o === void 0 ? ug : o, u = c ? 255 : 448, d = function(e) {
			let t = BigInt(6) * e;
			return (n, r, i) => {
				let a = r + i, o = ((t + i - r) * n + r) % e;
				return {
					x_2: o,
					x_3: a - o
				};
			};
		}(n), f = c ? 32 : 56, p = BigInt(c ? 9 : 5), m = BigInt(c ? 121665 : 39081), h = c ? ov ** BigInt(254) : ov ** BigInt(447), g = h + (c ? BigInt(8) * (ov ** BigInt(251) - av) : BigInt(4) * (ov ** BigInt(445) - av)) + av, _ = (e) => n1(e, n), v = y(p);
		function y(e) {
			return n_(_(e), f);
		}
		function b(e) {
			return e_(i(r_(tg(e, f, "scalar"))));
		}
		let x = new Set(c ? [
			iv,
			av,
			n - av,
			BigInt("325606250916557431795983626356110631294008115727848805560023387167927233504"),
			BigInt("39382357235489614581723060781553021112529911719440698176882885853963445705823")
		] : [
			iv,
			av,
			n - av
		]);
		function S(e, t) {
			let r = function(e) {
				let t = r_(tg(e, f, "uCoordinate"));
				return c && (t[31] &= 127), _(e_(t));
			}(t);
			if (x.has(r)) throw Error("invalid private or public key received");
			let i = function(e, t) {
				o_("u", e, iv, n), o_("scalar", t, h, g);
				let r = n + e, i = av, o = iv, s = e, c = av, l = t ^ t >> av;
				for (let e = BigInt(u - 1); e >= iv; e--) {
					let t = sv(n, l >> e);
					({x_2: i, x_3: s} = d(t, i, s)), {x_2: o, x_3: c} = d(t, o, c);
					let a = i + o, u = _(a * a), f = i - o, p = _(f * f), h = u - p, g = s + c, v = s - c, y = _(v * a), b = _(g * f), x = y + b, S = y - b;
					s = _(x * x), c = _(r * _(S * S)), i = _(u * p), o = _(h * (u + _(m * h)));
				}
				let f = sv(n, t);
				({x_2: i, x_3: s} = d(f, i, s)), {x_2: o, x_3: c} = d(f, o, c);
				let p = a(o);
				return _(i * p);
			}(r, b(e));
			if (i === iv) throw Error("invalid private or public key received");
			return y(i);
		}
		function C(e) {
			if (s === void 0) return S(e, v);
			let t = b(e);
			o_("scalar", t, h, g);
			let n = _(s(t));
			if (n === iv) throw Error("invalid private or public key received");
			return y(n);
		}
		let w = {
			secretKey: f,
			publicKey: f,
			seed: f
		}, T = (e) => (e = e === void 0 ? l(f) : e, tg(e, w.seed, "seed"), e), ee = { randomSecretKey: T };
		return Object.freeze(w), Object.freeze(ee), Object.freeze({
			keygen: h0(T, C),
			getSharedSecret: S,
			getPublicKey: C,
			scalarMult: S,
			scalarMultBase: C,
			utils: ee,
			GuBytes: v.slice(),
			lengths: w
		});
	}({
		P: e,
		type: "x25519",
		powPminus2: t,
		adjustScalarBytes: _v,
		scalarMultBase: (n) => {
			let r = n1(n, ty.Fn.ORDER);
			if (r === cv) return cv;
			let i = ty.BASE.multiply(r);
			return n1((i.Z + i.Y) * t(n1(i.Z - i.Y, e)), e);
		}
	});
})();
new TextEncoder(), new TextDecoder("utf-8", { fatal: !0 });
// ../media/src/freenet.ts
var sy = () => {};
async function cy(e, { timeoutMs: t = 9e3, onNotify: n = sy } = {}) {
	let r = await Promise.resolve().then(() => /* @__PURE__ */ u(nh(), 1));
	return new Promise((i, a) => {
		let o = !1, s = new r.FreenetWsApi(new URL(e), {
			onContractPut: sy,
			onContractGet: sy,
			onContractUpdate: sy,
			onDelegateResponse: sy,
			onContractNotFound: sy,
			onContractUpdateNotification: (e) => {
				try {
					n(e?.key?.encode?.() ?? null);
				} catch {}
			},
			onErr: () => {},
			onOpen: () => {
				o || (o = !0, clearTimeout(c), i(s));
			},
			onClose: () => {
				o || (o = !0, clearTimeout(c), a(Error("Freenet disconnected")));
			}
		}, ""), c = setTimeout(() => {
			if (!o) {
				o = !0;
				try {
					s.ws?.close();
				} catch {}
				a(Error("Freenet connection timeout"));
			}
		}, t);
	});
}
// ../core/src/index.ts
var ly = Object.freeze({
	conversationId: "fimgur",
	authorId: "fimgur",
	epoch: 0
}), uy = /^[0-9a-f]{64}$/, dy = /^[A-Za-z0-9_.:-]{1,64}$/, fy = /^[a-z0-9_-]{1,32}$/;
function py(e, t) {
	if (!uy.test(e)) throw new f("INVALID", "Invalid " + t);
}
function my(e, t, n = 64) {
	if (!dy.test(e) || e.length > n) throw new f("INVALID", "Invalid " + t);
}
function hy(e) {
	let t = e.slice(0, 64);
	if (e.length < 66 || e[64] !== ":") throw new f("INVALID", "Invalid composite id");
	py(t, "owner id");
	let n = e.slice(65);
	return my(n, "local id"), [t, n];
}
var gy = new TextDecoder("utf-8", { fatal: !0 });
new TextEncoder();
function _y(e) {
	let t;
	try {
		t = JSON.parse(gy.decode(ec(e)));
	} catch {
		throw new f("INVALID", "Invalid Freeimg share token");
	}
	if (!t || typeof t != "object" || Array.isArray(t)) throw new f("INVALID", "Invalid Freeimg share token");
	if (tu(t).mode !== "public") throw new f("INVALID", "Freeimg only shares public images");
	return t;
}
function e2(e) {
	return _y(e), e;
}
// ../protocol/src/errors.ts
var Y = class extends Error {
	code;
	constructor(e, t) {
		super(t), this.name = "ProtocolError", this.code = e;
	}
}, 
// ../protocol/src/canonical.ts
t2 = new TextEncoder(), n2 = new TextDecoder("utf-8", { fatal: !0 });
function r2(e, t) {
	if (!function(e) {
		for (let t = 0; t < e.length; t++) {
			let n = e.charCodeAt(t);
			if (n >= 55296 && n <= 56319) {
				let n = e.charCodeAt(t + 1);
				if (!(n >= 56320 && n <= 57343)) return !1;
				t++;
			} else if (n >= 56320 && n <= 57343) return !1;
		}
		return !0;
	}(e)) throw new Y("INVALID", "Unpaired surrogate in JSON string");
	let n = "\"";
	for (let t of e) {
		let e = t.codePointAt(0);
		n += t === "\"" ? "\\\"" : t === "\\" ? "\\\\" : e === 8 ? "\\b" : e === 12 ? "\\f" : e === 10 ? "\\n" : e === 13 ? "\\r" : e === 9 ? "\\t" : e < 32 ? "\\u" + e.toString(16).padStart(4, "0") : t;
	}
	t.push(n + "\"");
}
function i2(e, t, n) {
	if (n > 32) throw new Y("INVALID", "JSON nesting too deep");
	if (e === null) t.push("null");
	else if (typeof e == "boolean") t.push(e ? "true" : "false");
	else if (typeof e == "number") {
		if (!Number.isSafeInteger(e)) throw new Y("INVALID", "Only safe integers are allowed");
		t.push(String(e));
	} else if (typeof e == "string") r2(e, t);
	else if (Array.isArray(e)) {
		t.push("[");
		for (let r = 0; r < e.length; r++) r && t.push(","), i2(e[r], t, n + 1);
		t.push("]");
	} else if (typeof e == "object") {
		let r = Object.getPrototypeOf(e);
		if (r !== Object.prototype && r !== null) throw new Y("INVALID", "Unsupported JSON value");
		let i = Object.keys(e).sort((e, t) => function(e, t) {
			let n = Math.min(e.length, t.length);
			for (let r = 0; r < n; r++) if (e[r] !== t[r]) return e[r] - t[r];
			return e.length - t.length;
		}(t2.encode(e), t2.encode(t)));
		t.push("{");
		for (let r = 0; r < i.length; r++) {
			let a = i[r], o = e[a];
			if (o === void 0) throw new Y("INVALID", "Undefined JSON value");
			r && t.push(","), r2(a, t), t.push(":"), i2(o, t, n + 1);
		}
		t.push("}");
	} else throw new Y("INVALID", "Unsupported JSON value");
}
function a2(e) {
	let t = [];
	return i2(e, t, 0), t.join("");
}
function o2(e) {
	return t2.encode(a2(e));
}
function s2(e) {
	let t, n;
	try {
		t = n2.decode(e);
	} catch {
		throw new Y("INVALID", "State is not valid UTF-8");
	}
	try {
		n = JSON.parse(t);
	} catch {
		throw new Y("INVALID", "State is not valid JSON");
	}
	if (a2(n) !== t) throw new Y("INVALID", "State is not canonical JSON");
	return n;
}
function c2(e) {
	if (!l2(e)) throw new Y("INVALID", "Expected object");
	if (!u2(e, "signature")) throw new Y("INVALID", "Missing signature");
	let t = {};
	for (let n of Object.keys(e)) n !== "signature" && (t[n] = e[n]);
	return t;
}
function l2(e) {
	if (!e || typeof e != "object" || Array.isArray(e)) return !1;
	let t = Object.getPrototypeOf(e);
	return t === Object.prototype || t === null;
}
function u2(e, t) {
	return Object.prototype.hasOwnProperty.call(e, t);
}
// ../protocol/src/crypto.ts
var d2 = "fimgur.sig.v1\n", f2 = "fimgur.prekey-bundle.v1", p2 = "prekey:bundle", m2 = "prekeys/1", h2 = new TextEncoder(), g2 = new TextDecoder("utf-8", { fatal: !0 });
function _2(e) {
	let t = "";
	for (let n of e) t += n.toString(16).padStart(2, "0");
	return t;
}
function e4(e) {
	if (typeof e != "string" || e.length % 2 || !/^[0-9a-f]*$/.test(e)) throw new Y("INVALID", "Invalid lowercase hex");
	let t = new Uint8Array(e.length / 2);
	for (let n = 0; n < t.length; n++) t[n] = parseInt(e.slice(n * 2, n * 2 + 2), 16);
	return t;
}
function t4(e) {
	let t = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", n = "", r = 0;
	for (; r + 2 < e.length; r += 3) {
		let i = e[r] << 16 | e[r + 1] << 8 | e[r + 2];
		n += t[i >> 18 & 63] + t[i >> 12 & 63] + t[i >> 6 & 63] + t[i & 63];
	}
	let i = e.length - r;
	if (i === 1) {
		let i = e[r] << 16;
		n += t[i >> 18 & 63] + t[i >> 12 & 63];
	} else if (i === 2) {
		let i = e[r] << 16 | e[r + 1] << 8;
		n += t[i >> 18 & 63] + t[i >> 12 & 63] + t[i >> 6 & 63];
	}
	return n;
}
function n4(e) {
	if (typeof e != "string" || !/^[A-Za-z0-9_-]*$/.test(e) || e.length % 4 == 1) throw new Y("INVALID", "Invalid base64url");
	let t = [], n = 0, r = 0;
	for (let i of e) {
		let e = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_".indexOf(i);
		if (e < 0) throw new Y("INVALID", "Invalid base64url");
		n = n << 6 | e, (r += 6) >= 8 && (r -= 8, t.push(n >> r & 255));
	}
	if (r && n & (1 << r) - 1) throw new Y("INVALID", "Non-canonical base64url");
	return Uint8Array.from(t);
}
function r4(e) {
	return fa(e);
}
function i4(e) {
	return r4(h2.encode(e))[0].toString(16).padStart(2, "0");
}
function a4(...e) {
	let t = 0;
	for (let n of e) t += n.length;
	let n = new Uint8Array(t), r = 0;
	for (let t of e) n.set(t, r), r += t.length;
	return n;
}
function o4(e, t) {
	return A(a4(t, e));
}
function s4(e, t) {
	return a4(h2.encode(d2), h2.encode(e), Uint8Array.of(10), h2.encode(a2(t)));
}
function c4(e, t, n) {
	return _2(ay.sign(s4(t, n), e));
}
function l4(e, t, n, r) {
	try {
		let i = e4(e);
		if (i.length !== 32 || r.length !== 128) return !1;
		let a = e4(r);
		return a.length === 64 && ay.verify(a, s4(t, n), i);
	} catch {
		return !1;
	}
}
var u4 = 16;
function d4(e, t, n, r, i) {
	let a = ay.utils.toMontgomerySecret(e), o = ay.utils.toMontgomery(r), s = oy.getSharedSecret(a, o), c = [n, t].sort();
	return ui(fa, s, r4(h2.encode(c.join("|"))), h2.encode(`Fimgur/v1/private-message/${i}`), 32);
}
var f4 = h2.encode("fimgur.privmsg.v2\n");
function p4(e, t, n) {
	if (o3(t.ciphertext)) {
		if (!n) throw new Y("INVALID", "Cannot decrypt private message: missing prekey store");
		return s3(e, t, n).plaintext;
	}
	let r = _2(ay.getPublicKey(e)), i;
	if (r === t.recipientId) i = t.senderId;
	else if (r === t.senderId) i = t.recipientId;
	else throw new Y("INVALID", "Key does not belong to this conversation");
	let a = d4(e, i, r, e4(i), t.messageId), o = n4(t.ciphertext);
	if (o.length < 28) throw new Y("INVALID", "Ciphertext too short");
	let s = o.subarray(0, 12), c = o.subarray(12), l = h2.encode(`fimgur.private-message.v1
${t.senderId}
${t.recipientId}
${t.messageId}`);
	try {
		return g2.decode(ii(a, s, l).decrypt(c));
	} catch {
		throw new Y("INVALID", "Cannot decrypt private message");
	}
}
function m4(e, t) {
	return `fimgur.prekey.v1:${e}:${t}`;
}
function h4(e) {
	return typeof e == "string" && /^[A-Za-z0-9_.:-]{1,64}$/.test(e);
}
function g4(e) {
	if (typeof e != "string" || !/^[A-Za-z0-9_-]+$/.test(e)) return !1;
	try {
		return n4(e).length === 32;
	} catch {
		return !1;
	}
}
function _4(e, t) {
	if (!e || typeof e != "object" || Array.isArray(e) || Object.keys(e).some((e) => e !== "id" && e !== "pub") || !("id" in e) || !("pub" in e) || !h4(e.id) || !g4(e.pub)) throw new Y("INVALID", `Invalid prekey ${t}`);
	return {
		id: e.id,
		pub: e.pub
	};
}
function e3(e) {
	var t;
	if (!e || typeof e != "object" || Array.isArray(e)) throw new Y("INVALID", "Invalid prekey bundle");
	let n = [
		"v",
		"identity",
		"spk",
		"otks",
		"createdAt",
		"revision",
		"signature"
	];
	for (let t of Object.keys(e)) if (!n.includes(t)) throw new Y("INVALID", `Unexpected prekey bundle field ${t}`);
	for (let t of n) if (!(t in e)) throw new Y("INVALID", `Missing prekey bundle field ${t}`);
	if (e.v !== 1) throw new Y("INVALID", "Unsupported prekey bundle version");
	if (!(typeof (t = e.identity) == "string" && /^[0-9a-f]{64}$/.test(t))) throw new Y("INVALID", "Invalid prekey bundle identity");
	let r = _4(e.spk, "spk");
	if (!Array.isArray(e.otks) || e.otks.length > 64) throw new Y("INVALID", "Invalid prekey bundle otks");
	let i = /* @__PURE__ */ new Set([r.id]), a = e.otks.map((e) => {
		let t = _4(e, "otk");
		if (i.has(t.id)) throw new Y("INVALID", "Duplicate prekey id");
		return i.add(t.id), t;
	});
	if (typeof e.createdAt != "number" || !Number.isSafeInteger(e.createdAt) || e.createdAt < 0) throw new Y("INVALID", "Invalid prekey bundle createdAt");
	if (typeof e.revision != "number" || !Number.isSafeInteger(e.revision) || e.revision < 1) throw new Y("INVALID", "Invalid prekey bundle revision");
	if (typeof e.signature != "string" || e.signature.length !== 128 || !/^[0-9a-f]+$/.test(e.signature)) throw new Y("INVALID", "Invalid prekey bundle signature encoding");
	if (!l4(e.identity, "fimgur.prekey-bundle.v1", c2(e), e.signature)) throw new Y("INVALID", "Invalid prekey bundle signature");
	return {
		v: 1,
		identity: e.identity,
		spk: r,
		otks: a,
		createdAt: e.createdAt,
		revision: e.revision,
		signature: e.signature
	};
}
function t3(e, t) {
	let n = {
		v: 1,
		identity: e.publicKeyHex,
		spk: {
			id: t.spk.id,
			pub: t.spk.pub
		},
		otks: t.otks.map((e) => ({
			id: e.id,
			pub: e.pub
		})),
		createdAt: t.createdAt,
		revision: t.revision
	}, r = c4(e.secretKey, f2, n);
	return e3({
		...n,
		signature: r
	});
}
function n3(e) {
	let t;
	try {
		t = JSON.parse(g2.decode(n4(e)));
	} catch {
		throw new Y("INVALID", "Invalid prekey bundle encoding");
	}
	return e3(t);
}
function r3(e, t) {
	let n = oy.utils.randomSecretKey(), r = t4(oy.getPublicKey(n)), i = t4(tt(8));
	for (; e.get(m4(i, t)) || e.get(m4(i, t === "spk" ? "otk" : "spk"));) i = t4(tt(8));
	return e.set(m4(i, t), n), {
		id: i,
		pub: r
	};
}
function i3(e, t, n, r, i, a) {
	let o = [e, t].sort(), s = r4(h2.encode(`${o[0]}|${o[1]}|${r}|${i ?? ""}`));
	return ui(fa, a4(...a), s, h2.encode(`Fimgur/v2/private-message/${n}`), 32);
}
function a3(e, t, n, r, i, a) {
	return h2.encode(`fimgur.private-message.v2
${e}
${t}
${n}
${r}
${i ?? ""}
${a}`);
}
function o3(e) {
	try {
		let t = n4(e);
		if (t.length < f4.length) return !1;
		for (let e = 0; e < f4.length; e++) if (t[e] !== f4[e]) return !1;
		return !0;
	} catch {
		return !1;
	}
}
function s3(e, t, n, r = {}) {
	let i = function(e) {
		let t = n4(e), n;
		if (!o3(e)) throw new Y("INVALID", "Invalid v2 private message magic");
		try {
			n = JSON.parse(g2.decode(t.subarray(f4.length)));
		} catch {
			throw new Y("INVALID", "Invalid v2 private message envelope");
		}
		if (!n || typeof n != "object" || Array.isArray(n)) throw new Y("INVALID", "Invalid v2 private message envelope");
		let r = n, i = [
			"v",
			"spkId",
			"epk",
			"nonce",
			"ct"
		], a = [...i, "otkId"];
		for (let e of Object.keys(r)) if (!a.includes(e)) throw new Y("INVALID", "Invalid v2 private message envelope");
		for (let e of i) if (!(e in r)) throw new Y("INVALID", "Invalid v2 private message envelope");
		if (r.v !== 2) throw new Y("INVALID", "Unsupported private message version");
		if (!h4(r.spkId) || "otkId" in r && !h4(r.otkId)) throw new Y("INVALID", "Invalid v2 private message prekey id");
		if (!g4(r.epk)) throw new Y("INVALID", "Invalid v2 private message epk");
		if (typeof r.nonce != "string" || n4(r.nonce).length !== 12) throw new Y("INVALID", "Invalid v2 private message nonce");
		if (typeof r.ct != "string" || n4(r.ct).length < u4) throw new Y("INVALID", "Invalid v2 private message ciphertext");
		return {
			v: 2,
			spkId: r.spkId,
			..."otkId" in r ? { otkId: r.otkId } : {},
			epk: r.epk,
			nonce: r.nonce,
			ct: r.ct
		};
	}(t.ciphertext);
	if (_2(ay.getPublicKey(e)) !== t.recipientId) throw new Y("INVALID", "Key does not belong to this conversation");
	let a = n.get(m4(i.spkId, "spk")), o;
	if (!a || a.length !== 32 || i.otkId !== void 0 && (!(o = n.get(m4(i.otkId, "otk"))) || o.length !== 32)) throw new Y("INVALID", "Cannot decrypt private message: missing prekey");
	let s = n4(i.epk), c = [oy.getSharedSecret(a, s)];
	o && c.push(oy.getSharedSecret(o, s));
	let l = ay.utils.toMontgomery(e4(t.senderId));
	c.push(oy.getSharedSecret(a, l));
	let u = i3(t.senderId, t.recipientId, t.messageId, i.spkId, i.otkId, c), d = a3(t.senderId, t.recipientId, t.messageId, i.spkId, i.otkId, i.epk), f;
	try {
		f = g2.decode(ii(u, n4(i.nonce), d).decrypt(n4(i.ct)));
	} catch {
		throw new Y("INVALID", "Cannot decrypt private message");
	}
	return i.otkId === void 0 ? { plaintext: f } : (r.consume !== !1 && n.delete(m4(i.otkId, "otk")), {
		plaintext: f,
		consumedOtkId: i.otkId
	});
}
var c3 = u6("b1877167b44e0854767e510937ca705269bb3d58ef843ed6873ed3c00daaec5f"), l3 = u6("f70091f7236a7e092eec73f983a2da4df5eac8c9d97b91c40f33c3872473c5ff"), u3 = Object.freeze({
	identity: "fimgur.identity.v1",
	handle: "fimgur.handle.v1",
	post: "fimgur.post.v1",
	collection: "fimgur.collection.v1",
	release: "fimgur.release.v1",
	discovery: "fimgur.discovery.v1",
	journal: "fimgur.journal.v1",
	comment: "fimgur.comment.v1",
	vote: "fimgur.vote.v1",
	view: "fimgur.view.v1",
	social: "fimgur.social.v1",
	notification: "fimgur.notification.v1",
	private: "fimgur.private.v1",
	moderation: "fimgur.moderation.v1",
	"public-feed": "fimgur.public-feed.v1"
}), d3 = Object.freeze({
	identity: 32768,
	handle: 8192,
	post: 262144,
	journal: 262144,
	comment: 524288,
	vote: 1048576,
	view: 524288,
	collection: 262144,
	social: 262144,
	discovery: 524288,
	notification: 262144,
	private: 262144,
	moderation: 262144,
	release: 65536,
	"public-feed": 524288
}), f3 = /* @__PURE__ */ new Set([
	"handle",
	"journal",
	"comment",
	"vote",
	"view",
	"social",
	"notification",
	"private",
	"moderation",
	"public-feed"
]), p3 = Object.freeze({
	identityDevice: "fimgur.identity-device.v1",
	handleClaim: "fimgur.handle-claim.v1",
	journalEntry: "fimgur.journal-entry.v1",
	comment: "fimgur.comment.v1",
	vote: "fimgur.vote.v1",
	view: "fimgur.view.v1",
	socialEdge: "fimgur.social-edge.v1",
	notification: "fimgur.notification.v1",
	privateMessage: "fimgur.private-message.v1",
	prekeyBundle: f2,
	moderationRecord: "fimgur.moderation-record.v1",
	publicFeedEntry: "fimgur.public-feed-entry.v1"
});
function m3(e, t) {
	return typeof e == "string" && e.length === t && /^[0-9a-f]*$/.test(e);
}
function h3(e) {
	return m3(e, 64);
}
function g3(e) {
	return m3(e, 128);
}
function _3(e, t = 1, n = 2 ** 53 - 1) {
	return typeof e == "string" && e.length >= t && e.length <= n && /^[A-Za-z0-9_.:-]*$/.test(e);
}
function e6(e) {
	return _3(e, 1, 64);
}
function t6(e) {
	return typeof e == "string" && /^[a-z0-9_-]{1,32}$/.test(e);
}
function n6(e) {
	return typeof e == "string" && /^[a-z0-9_]{3,32}$/.test(e);
}
function r6(e) {
	return m3(e, 2);
}
function i6(e) {
	if (typeof e != "string" || !/^\d{4}-\d{2}-\d{2}$/.test(e)) return !1;
	let t = Number(e.slice(0, 4)), n = Number(e.slice(5, 7)), r = Number(e.slice(8, 10));
	return t >= 1970 && n >= 1 && n <= 12 && r >= 1 && r <= 31;
}
function a6(e) {
	return e === "00" || e === "01" || e === "02" || e === "03";
}
function o6(e, t, n) {
	return typeof e == "string" && e.length >= t && e.length <= n && /^[0-9]+$/.test(e);
}
function s6(e) {
	if (typeof e != "string" || !e || e.length > 48) return !1;
	let t = e.split("/");
	return t.length < 1 || t.length > 2 ? !1 : t.every((e) => e.length >= 1 && e.length <= 24 && e !== "." && e !== ".." && /^[A-Za-z0-9_.-]+$/.test(e));
}
function c6(e) {
	return typeof e == "string" && /^[a-z0-9._-]{1,64}$/.test(e);
}
var l6 = [
	"latest",
	"trending",
	"top",
	"tag",
	"search"
];
function u6(e) {
	let t = new Uint8Array(e.length / 2);
	for (let n = 0; n < t.length; n++) t[n] = parseInt(e.slice(n * 2, n * 2 + 2), 16);
	return t;
}
var d6 = Object.fromEntries(Object.entries(u3).map(([e, t]) => [t, e]));
function f6(e) {
	if (!e.length || e.length > 1024) throw new Y("INVALID", "Invalid contract parameters size");
	let t = s2(e);
	if (!Array.isArray(t) || t.length < 1) throw new Y("INVALID", "Invalid contract parameters");
	let n = t.map((e) => {
		if (typeof e != "string") throw new Y("INVALID", "Contract parameters must be strings");
		return e;
	}), r = n[0], i = d6[r];
	if (!i) throw new Y("UNSUPPORTED", "Unknown Freeimg contract kind");
	let a = n.slice(1);
	if (!function(e, t) {
		switch (e) {
			case "identity": return t.length === 1 && h3(t[0]);
			case "handle": return t.length === 1 && n6(t[0]);
			case "post":
			case "collection": return t.length === 2 && h3(t[0]) && e6(t[1]);
			case "release": return t.length === 2 && c6(t[0]) && h3(t[1]);
			case "discovery": return t.length === 4 && l6.includes(t[0]) && h3(t[1]) && _3(t[2], 1, 96) && r6(t[3]);
			case "journal": return t.length === 2 && h3(t[0]) && s6(t[1]);
			case "comment": return t.length === 4 && e6(t[0]) && o6(t[1], 1, 12) && r6(t[2]) && s6(t[3]);
			case "vote": return t.length === 2 && _3(t[0], 1, 160) && r6(t[1]);
			case "view": return t.length === 4 && _3(t[0], 1, 160) && o6(t[1], 1, 12) && r6(t[2]) && s6(t[3]);
			case "social": return t.length === 2 && h3(t[0]) && r6(t[1]);
			case "notification":
			case "private": return t.length === 2 && h3(t[0]) && s6(t[1]);
			case "moderation": return t.length === 1 && h3(t[0]);
			case "public-feed": return t.length === 2 && i6(t[0]) && a6(t[1]);
		}
	}(i, a)) throw new Y("INVALID", "Malformed contract parameters");
	return {
		kind: i,
		tag: r,
		args: a,
		raw: e
	};
}
function p6(e, t) {
	let n = o2([e, ...t]);
	return f6(n), n;
}
var X = Object.freeze({
	identity: (e) => p6(u3.identity, [e]),
	handle: (e) => p6(u3.handle, [e]),
	post: (e, t) => p6(u3.post, [e, t]),
	collection: (e, t) => p6(u3.collection, [e, t]),
	release: (e, t) => p6(u3.release, [e, t]),
	discovery: (e, t, n, r) => p6(u3.discovery, [
		e,
		t,
		n,
		r
	]),
	journal: (e, t) => p6(u3.journal, [e, t]),
	comment: (e, t, n, r) => p6(u3.comment, [
		e,
		String(t),
		n,
		r
	]),
	vote: (e, t) => p6(u3.vote, [e, t]),
	view: (e, t, n, r) => p6(u3.view, [
		e,
		String(t),
		n,
		r
	]),
	social: (e, t) => p6(u3.social, [e, t]),
	notification: (e, t) => p6(u3.notification, [e, t]),
	private: (e, t) => p6(u3.private, [e, t]),
	moderation: (e) => p6(u3.moderation, [e]),
	publicFeed: (e, t) => p6(u3["public-feed"], [e, t])
});
function m6(e = Date.now()) {
	let t = typeof e == "number" ? new Date(e) : e;
	return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-${String(t.getUTCDate()).padStart(2, "0")}`;
}
function h6(e) {
	let t = parseInt(i4(e).slice(0, 2), 16);
	return String(t % 4).padStart(2, "0");
}
function g6() {
	return [
		"00",
		"01",
		"02",
		"03"
	];
}
function _6(e = 12) {
	return t4(tt(e));
}
function eb(e, t = {}) {
	let n = t.epoch ?? 0, r = t.shard ?? "00", i = t.segment ?? "00001";
	return X.comment(e, n, r, i);
}
function tb(e) {
	return i4(e);
}
function nb(e, t) {
	return X.vote(e, tb(t));
}
function rb(e) {
	return (parseInt(i4(e).slice(0, 2), 16) % 16).toString(16).padStart(2, "0");
}
function ib() {
	let e = [];
	for (let t = 0; t < 16; t++) e.push(t.toString(16).padStart(2, "0"));
	return e;
}
function ab(e, t = {}) {
	let n = t.shard ?? (t.viewId ? rb(t.viewId) : "00");
	return X.view(e, t.epoch ?? 0, n, t.segment ?? "00001");
}
function ob(e, t, n = "follow") {
	return i4(`${n}:${e}:${t}`);
}
function sb(e, t, n, r = "follow") {
	return X.social(e, ob(t, n, r));
}
// ../protocol/src/schema.ts
function Z(e) {
	throw new Y("INVALID", e);
}
function cb(e, t = "value") {
	return l2(e) || Z(`Expected object for ${t}`), e;
}
function lb(e, t, n = []) {
	for (let r of Object.keys(e)) !t.includes(r) && !n.includes(r) && Z(`Unexpected field ${r}`);
	for (let n of t) u2(e, n) || Z(`Missing field ${n}`);
}
function ub(e, t) {
	return u2(e, t) || Z(`Missing field ${t}`), e[t];
}
function Q(e, t) {
	let n = ub(e, t);
	return typeof n != "string" && Z(`Expected string field ${t}`), n;
}
function db(e, t) {
	if (!u2(e, t)) return;
	let n = e[t];
	return typeof n != "string" && Z(`Expected string field ${t}`), n;
}
function fb(e, t) {
	let n = ub(e, t);
	return typeof n != "boolean" && Z(`Expected boolean field ${t}`), n;
}
function $(e, t) {
	let n = ub(e, t);
	return (typeof n != "number" || !Number.isSafeInteger(n) || n < 0) && Z(`Expected unsigned integer ${t}`), n;
}
function pb(e, t, n) {
	let r = ub(e, t);
	return (!Array.isArray(r) || r.length > n) && Z(`Expected array ${t}`), r.map((e) => (typeof e != "string" && Z(`Expected string in ${t}`), e));
}
var mb = new TextEncoder();
function hb(e, t) {
	mb.encode(e).length > t && Z("String exceeds limit");
}
function gb(e, t, n) {
	let r = ub(e, t);
	l2(r) || Z(`Expected object ${t}`), o2(r).length > n && Z(`Object ${t} exceeds budget`);
}
function _b(e) {
	for (let t = 1; t < e.length; t++) e[t - 1] >= e[t] && Z("Keys must be strictly sorted and unique");
}
function e8(e, t, n) {
	(function(e, t, n) {
		let r = e.signature;
		if (typeof r != "string") return !1;
		try {
			return l4(t, n, c2(e), r);
		} catch {
			return !1;
		}
	})(e, t, n) || Z("Invalid state signature");
}
function t8(e, t, n) {
	let r = Q(e, "signature");
	g3(r) || Z("Invalid signature encoding"), l4(t, n, c2(e), r) || Z("Invalid record signature");
}
function n8(e, t, n) {
	return e.length >= t && e.length <= n && e.length % 4 != 1 && /^[A-Za-z0-9_-]*$/.test(e);
}
function r8(e, t) {
	let n = cb(t);
	lb(n, [
		"version",
		"publicKey",
		"username",
		"displayName",
		"bio",
		"links",
		"devices",
		"deviceEpoch",
		"signer",
		"revision",
		"signature"
	], ["avatar", "banner"]), $(n, "version") !== 1 && Z("Unsupported identity version");
	let r = e.args[0];
	Q(n, "publicKey") !== r && Z("Identity publicKey mismatch");
	let i = Q(n, "username");
	/^[a-z0-9_.-]{1,32}$/.test(i) || Z("Invalid username"), hb(Q(n, "displayName"), 64), hb(Q(n, "bio"), 1024);
	let a = pb(n, "links", 16);
	for (let e of a) (!e || mb.encode(e).length > 256) && Z("Invalid identity link");
	u2(n, "avatar") && gb(n, "avatar", 4096), u2(n, "banner") && gb(n, "banner", 4096);
	let o = $(n, "deviceEpoch"), s = ub(n, "devices");
	(!Array.isArray(s) || s.length > 16) && Z("Invalid devices");
	let c = [];
	for (let e of s) {
		let t = cb(e, "device");
		lb(t, ["key", "proof"]);
		let n = Q(t, "key"), i = Q(t, "proof");
		h3(n) && g3(i) || Z("Invalid device grant"), l4(r, p3.identityDevice, {
			identity: r,
			device: n,
			epoch: o
		}, i) || Z("Invalid device proof"), c.push(n);
	}
	_b(c);
	let l = Q(n, "signer");
	h3(l) || Z("Invalid signer"), l !== r && !c.includes(l) && Z("Unauthorized identity signer");
	let u = $(n, "revision");
	return u === 0 && Z("Invalid revision"), e8(n, l, u3.identity), u;
}
function i8(e, t) {
	let n = cb(t);
	lb(n, [
		"version",
		"postId",
		"authorId",
		"title",
		"description",
		"tags",
		"items",
		"visibility",
		"status",
		"createdAt",
		"updatedAt",
		"revision",
		"signature"
	], ["contentWarning"]), $(n, "version") !== 1 && Z("Unsupported post version");
	let r = e.args[0];
	(Q(n, "authorId") !== r || Q(n, "postId") !== e.args[1]) && Z("Post scope mismatch"), hb(Q(n, "title"), 256), hb(Q(n, "description"), 8192);
	let i = pb(n, "tags", 16);
	for (let e of i) t6(e) || Z("Invalid post tag");
	_b(i);
	let a = db(n, "contentWarning");
	a !== void 0 && hb(a, 256);
	let o = ub(n, "items");
	(!Array.isArray(o) || o.length > 64) && Z("Invalid post items");
	let s = [];
	for (let e of o) {
		let t = cb(e, "media item");
		lb(t, [
			"id",
			"reference",
			"kind",
			"width",
			"height"
		], ["caption", "altText"]);
		let n = Q(t, "id");
		e6(n) || Z("Invalid media item id"), s.push(n), gb(t, "reference", 4096), [
			"image",
			"gif",
			"video"
		].includes(Q(t, "kind")) || Z("Invalid media kind");
		let r = $(t, "width"), i = $(t, "height");
		(!r || !i || r > 16384 || i > 16384 || r * i > 4e7) && Z("Invalid media dimensions");
		let a = db(t, "caption");
		a !== void 0 && hb(a, 1024);
		let o = db(t, "altText");
		o !== void 0 && hb(o, 1024);
	}
	new Set(s).size !== s.length && Z("Duplicate media item id"), ["public", "unlisted"].includes(Q(n, "visibility")) || Z("Invalid visibility"), ["active", "deleted"].includes(Q(n, "status")) || Z("Invalid status");
	let c = $(n, "createdAt");
	$(n, "updatedAt") < c && Z("updatedAt before createdAt");
	let l = $(n, "revision");
	return l === 0 && Z("Invalid revision"), e8(n, r, u3.post), l;
}
function a8(e, t) {
	let n = cb(t);
	lb(n, [
		"version",
		"collectionId",
		"owner",
		"name",
		"visibility",
		"entries",
		"revision",
		"signature"
	], ["description", "encrypted"]), $(n, "version") !== 1 && Z("Unsupported collection version");
	let r = e.args[0];
	(Q(n, "owner") !== r || Q(n, "collectionId") !== e.args[1]) && Z("Collection scope mismatch"), hb(Q(n, "name"), 128);
	let i = db(n, "description");
	i !== void 0 && hb(i, 1024);
	let a = Q(n, "visibility");
	[
		"public",
		"unlisted",
		"private"
	].includes(a) || Z("Invalid visibility");
	let o = ub(n, "entries");
	(!Array.isArray(o) || o.length > 512) && Z("Invalid collection entries");
	let s = null;
	for (let e of o) {
		let t = cb(e, "collection entry");
		lb(t, [
			"postId",
			"addedAt",
			"position"
		]);
		let n = Q(t, "postId");
		o8(n, 1, 160) || Z("Invalid collection postId"), $(t, "addedAt");
		let r = Q(t, "position");
		o8(r, 1, 64) || Z("Invalid collection position");
		let i = [r, n];
		s && (s[0] > i[0] || s[0] === i[0] && s[1] >= i[1]) && Z("Collection entries not sorted"), s = i;
	}
	if (a === "private") {
		o.length && Z("Private collection carries plaintext entries"), (Q(n, "name") !== "" || u2(n, "description")) && Z("Private collection leaks plaintext metadata");
		let e = cb(ub(n, "encrypted"), "encrypted");
		lb(e, [
			"alg",
			"nonce",
			"ciphertext"
		]), Q(e, "alg") !== "aes-256-gcm" && Z("Unsupported collection cipher"), n8(Q(e, "nonce"), 16, 16) || Z("Invalid nonce");
		let t = Q(e, "ciphertext");
		n8(t, 24, 2e5) || Z("Invalid ciphertext"), Math.floor(t.length * 3 / 4) < 17 && Z("Ciphertext too short");
	} else u2(n, "encrypted") && Z("Public collection must not carry ciphertext");
	let c = $(n, "revision");
	return c === 0 && Z("Invalid revision"), e8(n, r, u3.collection), c;
}
function o8(e, t, n) {
	return e.length >= t && e.length <= n && /^[A-Za-z0-9_.:-]*$/.test(e);
}
function s8(e, t) {
	let n = cb(t);
	lb(n, [
		"version",
		"protocol",
		"authority",
		"currentVersion",
		"wasmHash",
		"migrations",
		"revision",
		"signature"
	]), $(n, "version") !== 1 && Z("Unsupported release version");
	let r = e.args[1];
	(Q(n, "protocol") !== e.args[0] || Q(n, "authority") !== r) && Z("Release scope mismatch");
	let i = $(n, "currentVersion");
	i === 0 && Z("Invalid currentVersion"), m3(Q(n, "wasmHash"), 64) || Z("Invalid wasmHash");
	let a = ub(n, "migrations");
	(!Array.isArray(a) || a.length > 64) && Z("Invalid migrations");
	let o = null;
	for (let e of a) {
		let t = cb(e, "migration");
		lb(t, [
			"from",
			"to",
			"wasmHash"
		]);
		let n = $(t, "from"), r = $(t, "to");
		(n === 0 || r <= n || r > i || !m3(Q(t, "wasmHash"), 64)) && Z("Invalid migration"), o !== null && n <= o && Z("Migrations must be sorted by from"), o = n;
	}
	let s = $(n, "revision");
	return s === 0 && Z("Invalid revision"), e8(n, r, u3.release), s;
}
function c8(e, t) {
	let n = cb(t);
	lb(n, [
		"version",
		"index",
		"publisher",
		"bucket",
		"shard",
		"entries",
		"revision",
		"signature"
	]), $(n, "version") !== 1 && Z("Unsupported discovery version");
	let r = e.args[1];
	(Q(n, "index") !== e.args[0] || Q(n, "publisher") !== r || Q(n, "bucket") !== e.args[2] || Q(n, "shard") !== e.args[3]) && Z("Discovery scope mismatch");
	let i = ub(n, "entries");
	(!Array.isArray(i) || i.length > 1024) && Z("Invalid discovery entries");
	let a = [];
	for (let e of i) {
		let t = cb(e, "discovery entry");
		lb(t, [
			"postId",
			"authorId",
			"title",
			"tags",
			"createdAt",
			"postRevision",
			"scoreEstimate"
		], ["thumbnail"]);
		let n = Q(t, "postId"), r = Q(t, "authorId");
		e6(n) && h3(r) || Z("Invalid discovery entry ids"), a.push(`${r}/${n}`), hb(Q(t, "title"), 256);
		let i = pb(t, "tags", 16);
		for (let e of i) t6(e) || Z("Invalid discovery tag");
		_b(i), u2(t, "thumbnail") && gb(t, "thumbnail", 4096), $(t, "createdAt"), $(t, "postRevision") === 0 && Z("Invalid postRevision"), $(t, "scoreEstimate");
	}
	_b(a);
	let o = $(n, "revision");
	return o === 0 && Z("Invalid revision"), e8(n, r, u3.discovery), o;
}
function l8(e, t) {
	lb(t, [
		"handle",
		"owner",
		"identityId",
		"revision",
		"signature"
	]), Q(t, "handle") !== e.args[0] && Z("Handle record scope mismatch");
	let n = Q(t, "owner");
	h3(n) && Q(t, "identityId") === n || Z("Invalid handle owner");
	let r = $(t, "revision");
	return r === 0 && Z("Invalid revision"), t8(t, n, p3.handleClaim), {
		key: n,
		revision: r,
		value: t
	};
}
function u8(e, t) {
	lb(t, [
		"authorId",
		"eventId",
		"type",
		"target",
		"timestamp",
		"sequence",
		"signature"
	]);
	let n = e.args[0];
	Q(t, "authorId") !== n && Z("Journal author mismatch");
	let r = Q(t, "eventId");
	o8(r, 1, 128) || Z("Invalid eventId"), [
		"post.created",
		"post.updated",
		"post.deleted",
		"comment.created",
		"collection.updated"
	].includes(Q(t, "type")) || Z("Invalid journal type");
	let i = Q(t, "target");
	i || Z("Invalid journal target"), hb(i, 160), $(t, "timestamp");
	let a = $(t, "sequence");
	return a === 0 && Z("Invalid sequence"), t8(t, n, p3.journalEntry), {
		key: r,
		revision: a,
		value: t
	};
}
function d8(e, t) {
	lb(t, [
		"commentId",
		"postId",
		"authorId",
		"content",
		"revision",
		"createdAt",
		"deleted",
		"signature"
	], [
		"parentId",
		"attachment",
		"updatedAt"
	]), Q(t, "postId") !== e.args[0] && Z("Comment post mismatch");
	let n = Q(t, "authorId");
	h3(n) || Z("Invalid comment author");
	let r = Q(t, "commentId");
	e6(r) || Z("Invalid commentId");
	let i = Q(t, "content");
	hb(i, 8192), fb(t, "deleted") && i !== "" && Z("Deleted comment must not carry content");
	let a = db(t, "parentId");
	a !== void 0 && !o8(a, 1, 160) && Z("Invalid parentId"), u2(t, "attachment") && gb(t, "attachment", 4096);
	let o = $(t, "revision");
	o === 0 && Z("Invalid revision");
	let s = $(t, "createdAt");
	return u2(t, "updatedAt") && $(t, "updatedAt") < s && Z("updatedAt before createdAt"), t8(t, n, p3.comment), {
		key: `${n}/${r}`,
		revision: o,
		value: t
	};
}
function f8(e, t) {
	lb(t, [
		"targetId",
		"voterId",
		"value",
		"revision",
		"signature"
	]), Q(t, "targetId") !== e.args[0] && Z("Vote target mismatch");
	let n = Q(t, "voterId");
	h3(n) || Z("Invalid voterId");
	let r = function(e, t) {
		let n = ub(e, t);
		return typeof n == "number" && Number.isSafeInteger(n) || Z(`Expected integer ${t}`), n;
	}(t, "value");
	[
		-1,
		0,
		1
	].includes(r) || Z("Invalid vote value");
	let i = $(t, "revision");
	return i === 0 && Z("Invalid revision"), tb(n) !== e.args[1] && Z("Vote shard mismatch"), t8(t, n, p3.vote), {
		key: n,
		revision: i,
		value: t
	};
}
function p8(e, t) {
	lb(t, [
		"viewId",
		"postId",
		"viewerId",
		"viewedAt",
		"epoch",
		"shard",
		"segment",
		"revision",
		"signature"
	]), (Q(t, "postId") !== e.args[0] || Q(t, "epoch") !== e.args[1] || Q(t, "shard") !== e.args[2] || Q(t, "segment") !== e.args[3]) && Z("View scope mismatch");
	let n = Q(t, "viewId");
	o8(n, 1, 64) || Z("Invalid viewId");
	let r = Q(t, "viewerId");
	h3(r) || Z("Invalid viewerId"), $(t, "viewedAt");
	let i = $(t, "revision");
	return i === 0 && Z("Invalid revision"), rb(n) !== e.args[2] && Z("View shard mismatch"), t8(t, r, p3.view), {
		key: n,
		revision: i,
		value: t
	};
}
function m8(e, t) {
	lb(t, [
		"userId",
		"relation",
		"targetType",
		"targetId",
		"active",
		"revision",
		"signature"
	]);
	let n = e.args[0];
	Q(t, "userId") !== n && Z("Social edge user mismatch");
	let r = Q(t, "relation");
	[
		"follow",
		"block",
		"mute"
	].includes(r) || Z("Invalid social relation");
	let i = Q(t, "targetType"), a = Q(t, "targetId");
	i === "user" ? h3(a) || Z("Invalid follow user target") : i === "tag" ? t6(a) || Z("Invalid follow tag target") : Z("Invalid social target type"), fb(t, "active");
	let o = $(t, "revision");
	return o === 0 && Z("Invalid revision"), ob(i, a, r) !== e.args[1] && Z("Social shard mismatch"), t8(t, n, p3.socialEdge), {
		key: `${r}/${i}/${a}`,
		revision: o,
		value: t
	};
}
function h8(e, t) {
	lb(t, [
		"eventId",
		"recipientId",
		"senderId",
		"type",
		"targetId",
		"createdAt",
		"revision",
		"signature"
	]), Q(t, "recipientId") !== e.args[0] && Z("Notification recipient mismatch");
	let n = Q(t, "senderId");
	h3(n) || Z("Invalid senderId");
	let r = Q(t, "eventId");
	o8(r, 1, 128) || Z("Invalid eventId"), [
		"comment",
		"reply",
		"mention",
		"follow",
		"message"
	].includes(Q(t, "type")) || Z("Invalid notification type"), o8(Q(t, "targetId"), 1, 160) || Z("Invalid notification targetId"), $(t, "createdAt");
	let i = $(t, "revision");
	return i === 0 && Z("Invalid revision"), t8(t, n, p3.notification), {
		key: `${n}/${r}`,
		revision: i,
		value: t
	};
}
function g8(e, t) {
	lb(t, [
		"messageId",
		"senderId",
		"recipientId",
		"ciphertext",
		"createdAt",
		"revision",
		"signature"
	]), Q(t, "recipientId") !== e.args[0] && Z("Private message recipient mismatch");
	let n = Q(t, "senderId");
	h3(n) || Z("Invalid senderId");
	let r = Q(t, "messageId");
	o8(r, 1, 128) || Z("Invalid messageId");
	let i = Q(t, "ciphertext");
	(!n8(i, 24, 1e5) || Math.floor(i.length * 3 / 4) < 16) && Z("Invalid ciphertext"), $(t, "createdAt");
	let a = $(t, "revision");
	return a === 0 && Z("Invalid revision"), t8(t, n, p3.privateMessage), {
		key: `${n}/${r}`,
		revision: a,
		value: t
	};
}
function _8(e, t) {
	lb(t, [
		"recordId",
		"actorId",
		"kind",
		"targetId",
		"revision",
		"createdAt",
		"signature"
	], [
		"label",
		"reason",
		"action"
	]);
	let n = Q(t, "actorId");
	h3(n) || Z("Invalid actorId");
	let r = Q(t, "recordId");
	o8(r, 1, 128) || Z("Invalid recordId");
	let i = Q(t, "kind");
	if (o8(Q(t, "targetId"), 1, 160) || Z("Invalid targetId"), i === "label") {
		(n !== e.args[0] || u2(t, "action")) && Z("Invalid moderation label record");
		let r = db(t, "label");
		r !== void 0 && t6(r) || Z("Invalid label");
	} else if (i === "report") {
		u2(t, "action") && Z("Report must not carry action");
		let e = db(t, "label");
		e !== void 0 && !t6(e) && Z("Invalid report label");
		let n = db(t, "reason");
		n !== void 0 && hb(n, 512);
	} else if (i === "filter") {
		n !== e.args[0] && Z("Only the policy provider may publish filters");
		let r = db(t, "action");
		r !== void 0 && [
			"hide",
			"warn",
			"blur"
		].includes(r) || Z("Invalid filter action");
		let i = db(t, "label");
		i !== void 0 && !t6(i) && Z("Invalid filter label");
		let a = db(t, "reason");
		a !== void 0 && hb(a, 512);
	} else Z("Invalid moderation kind");
	$(t, "createdAt");
	let a = $(t, "revision");
	return a === 0 && Z("Invalid revision"), t8(t, n, p3.moderationRecord), {
		key: `${n}/${r}`,
		revision: a,
		value: t
	};
}
function ex(e, t) {
	lb(t, [
		"day",
		"shard",
		"postId",
		"authorId",
		"title",
		"tags",
		"createdAt",
		"postRevision",
		"deleted",
		"revision",
		"signature"
	], ["thumbnail"]), (Q(t, "day") !== e.args[0] || Q(t, "shard") !== e.args[1]) && Z("Public feed scope mismatch");
	let n = Q(t, "authorId");
	h3(n) || Z("Invalid public feed author"), h6(n) !== e.args[1] && Z("Public feed shard mismatch");
	let r = Q(t, "postId");
	e6(r) || Z("Invalid public feed postId"), hb(Q(t, "title"), 256);
	let i = pb(t, "tags", 16);
	for (let e of i) t6(e) || Z("Invalid public feed tag");
	_b(i), u2(t, "thumbnail") && gb(t, "thumbnail", 4096), $(t, "createdAt"), $(t, "postRevision") === 0 && Z("Invalid postRevision"), fb(t, "deleted");
	let a = $(t, "revision");
	return a === 0 && Z("Invalid revision"), t8(t, n, p3.publicFeedEntry), {
		key: `${n}/${r}`,
		revision: a,
		value: t
	};
}
function tx(e, t) {
	let n = cb(t);
	lb(n, [
		"version",
		"kind",
		"records"
	]), $(n, "version") !== 1 && Z("Unsupported log version"), Q(n, "kind") !== e.kind && Z("Record log kind mismatch");
	let r = ub(n, "records");
	Array.isArray(r) || Z("Invalid records");
	let i = [], a = null;
	for (let t of r) {
		let n = cb(t, "record"), r;
		switch (e.kind) {
			case "handle":
				r = l8(e, n);
				break;
			case "journal":
				r = u8(e, n);
				break;
			case "comment":
				r = d8(e, n);
				break;
			case "vote":
				r = f8(e, n);
				break;
			case "view":
				r = p8(e, n);
				break;
			case "social":
				r = m8(e, n);
				break;
			case "notification":
				r = h8(e, n);
				break;
			case "private":
				r = g8(e, n);
				break;
			case "moderation":
				r = _8(e, n);
				break;
			case "public-feed":
				r = ex(e, n);
				break;
			default: Z("Not a record log kind");
		}
		a !== null && !(a < r.key) && Z("Records must be sorted and unique"), a = r.key, i.push(r);
	}
	return i;
}
function nx(e, t, n) {
	if (t.length === 0 || t.length > d3[e.kind]) throw new Y("TOO_LARGE", `${e.kind} state exceeds ${d3[e.kind]} bytes limit`);
	let r = cb(n ?? s2(t));
	return function(e, t) {
		if (f3.has(e.kind)) return tx(e, t), 0;
		switch (e.kind) {
			case "identity": return r8(e, t);
			case "post": return i8(e, t);
			case "collection": return a8(e, t);
			case "release": return s8(e, t);
			case "discovery": return c8(e, t);
			default: Z("Unsupported contract kind");
		}
	}(e, r), r;
}
// ../protocol/src/build.ts
function rx(e, t, n, r) {
	let i = function(e, t, n) {
		let r = c4(t, n, e);
		return {
			...e,
			signature: r
		};
	}(t, n.secretKey, r);
	return nx(e, o2(i)), i;
}
function ix(e, t) {
	return tx(e, {
		version: 1,
		kind: e.kind,
		records: [t]
	}), t;
}
function ax(e, t, n) {
	let r = c4(t.secretKey, n, e);
	return {
		...e,
		signature: r
	};
}
function ox(e, t, n, r = 0) {
	return {
		key: n,
		proof: c4(e, p3.identityDevice, {
			identity: t,
			device: n,
			epoch: r
		})
	};
}
function sx(e, t, n) {
	let r = f6(e);
	if (r.kind !== "identity") throw new Y("INVALID", "Expected identity params");
	let i = r.args[0], a = [...t.devices ?? []].sort((e, t) => e.key < t.key ? -1 : +(e.key > t.key)), o = t.signer ?? i, s = {
		version: 1,
		publicKey: i,
		username: t.username,
		displayName: t.displayName ?? "",
		bio: t.bio ?? "",
		links: t.links ?? [],
		devices: a,
		deviceEpoch: t.deviceEpoch ?? 0,
		signer: o,
		revision: t.revision ?? 1
	};
	return t.avatar !== void 0 && (s.avatar = t.avatar), t.banner !== void 0 && (s.banner = t.banner), rx(r, s, n, u3.identity);
}
function cx(e = []) {
	return [...new Set(e.map((e) => e.trim().toLowerCase()).filter(Boolean))].sort();
}
function lx(e, t, n) {
	let r = f6(e);
	if (r.kind !== "post") throw new Y("INVALID", "Expected post params");
	let [i, a] = r.args, o = t.createdAt ?? Date.now(), s = t.items.map((e) => {
		let t = {
			id: e.id ?? _6(8),
			reference: e.reference,
			kind: e.kind ?? "image",
			width: e.width,
			height: e.height
		};
		return e.caption !== void 0 && (t.caption = e.caption), e.altText !== void 0 && (t.altText = e.altText), t;
	}), c = {
		version: 1,
		postId: a,
		authorId: i,
		title: t.title,
		description: t.description ?? "",
		tags: cx(t.tags),
		items: s,
		visibility: t.visibility ?? "public",
		status: t.status ?? "active",
		createdAt: o,
		updatedAt: t.updatedAt ?? o,
		revision: t.revision ?? 1
	};
	return t.contentWarning !== void 0 && (c.contentWarning = t.contentWarning), rx(r, c, n, u3.post);
}
function ux(e, t = {}, n) {
	let r = f6(e);
	if (r.kind !== "handle") throw new Y("INVALID", "Expected handle params");
	let i = r.args[0], a = t.owner ?? n.publicKeyHex;
	return ix(r, ax({
		handle: i,
		owner: a,
		identityId: a,
		revision: t.revision ?? 1
	}, n, p3.handleClaim));
}
function dx(e, t, n) {
	let r = f6(e);
	if (r.kind !== "comment") throw new Y("INVALID", "Expected comment params");
	if (t.postId !== r.args[0]) throw new Y("INVALID", "Comment postId does not match page params");
	let i = t.authorId ?? n.publicKeyHex, a = t.deleted ?? !1, o = {
		commentId: t.commentId ?? _6(),
		postId: t.postId,
		authorId: i,
		content: a ? "" : t.content,
		revision: t.revision ?? 1,
		createdAt: t.createdAt ?? Date.now(),
		deleted: a
	};
	return t.parentId !== void 0 && (o.parentId = t.parentId), t.attachment !== void 0 && (o.attachment = t.attachment), t.updatedAt !== void 0 && (o.updatedAt = t.updatedAt), ix(r, ax(o, n, p3.comment));
}
function fx(e, t = {}, n) {
	let r = f6(e);
	if (r.kind !== "view") throw new Y("INVALID", "Expected view params");
	if (t.postId !== void 0 && t.postId !== r.args[0]) throw new Y("INVALID", "View postId does not match page params");
	return ix(r, ax({
		viewId: t.viewId ?? _6(),
		postId: r.args[0],
		viewerId: n.publicKeyHex,
		viewedAt: t.viewedAt ?? Date.now(),
		epoch: r.args[1],
		shard: r.args[2],
		segment: r.args[3],
		revision: t.revision ?? 1
	}, n, p3.view));
}
function px(e, t, n) {
	let r = f6(e);
	if (r.kind !== "private") throw new Y("INVALID", "Expected private inbox params");
	if (t.recipientId !== r.args[0]) throw new Y("INVALID", "Private message recipient mismatch");
	let i = t.messageId ?? _6(), a = n.publicKeyHex, o = t.ciphertext === void 0 ? (() => {
		if (typeof t.plaintext != "string") throw new Y("INVALID", "Missing private message plaintext");
		return function(e, t, n, r, i) {
			let a = tt(12), o = ii(d4(e, n, t, e4(n), r), a, h2.encode(`fimgur.private-message.v1
${t}
${n}
${r}`)).encrypt(h2.encode(i)), s = new Uint8Array(12 + o.length);
			return s.set(a), s.set(o, 12), t4(s);
		}(n.secretKey, a, t.recipientId, i, t.plaintext);
	})() : t.ciphertext;
	return ix(r, ax({
		messageId: i,
		senderId: a,
		recipientId: t.recipientId,
		ciphertext: o,
		createdAt: t.createdAt ?? Date.now(),
		revision: t.revision ?? 1
	}, n, p3.privateMessage));
}
function mx(e, t, n) {
	let r = f6(e);
	if (r.kind !== "private") throw new Y("INVALID", "Expected private inbox params");
	let i = r.args[0];
	if (n.publicKeyHex !== i || t?.identity !== i) throw new Y("INVALID", "Prekey bundle can only be published in the owner inbox");
	let a = e3(t);
	return ix(r, ax({
		messageId: p2,
		senderId: i,
		recipientId: i,
		ciphertext: function(e) {
			return t4(h2.encode(a2(e3(e))));
		}(a),
		createdAt: a.createdAt,
		revision: a.revision
	}, n, p3.privateMessage));
}
// ../protocol/src/transport.ts
var hx = class {
	wasm;
	wasmHash;
	viewWasm;
	viewWasmHash;
	client;
	connect;
	timeoutMs;
	queue = Promise.resolve();
	stats = {
		puts: 0,
		gets: 0,
		updates: 0
	};
	constructor({ wasm: e, wasmHash: t = c3, viewWasm: n, viewWasmHash: r = l3, client: i = null, connect: a, timeoutMs: o = 3e4 }) {
		if (!(e instanceof Uint8Array) || !e.length) throw new Y("INVALID", "Social contract WASM missing");
		if (this.wasm = Uint8Array.from(e), typeof t == "string") {
			if (!/^[0-9a-f]{64}$/.test(t)) throw new Y("INVALID", "Invalid wasm hash");
			this.wasmHash = Uint8Array.from(t.match(/../g).map((e) => parseInt(e, 16)));
		} else this.wasmHash = Uint8Array.from(t);
		if (_2(this.wasmHash) !== "b1877167b44e0854767e510937ca705269bb3d58ef843ed6873ed3c00daaec5f") throw new Y("UNSUPPORTED", "Unexpected social contract WASM hash");
		if (typeof r == "string") {
			if (!/^[0-9a-f]{64}$/.test(r)) throw new Y("INVALID", "Invalid wasm hash");
			this.viewWasmHash = Uint8Array.from(r.match(/../g).map((e) => parseInt(e, 16)));
		} else this.viewWasmHash = Uint8Array.from(r);
		if (_2(this.viewWasmHash) !== "f70091f7236a7e092eec73f983a2da4df5eac8c9d97b91c40f33c3872473c5ff") throw new Y("UNSUPPORTED", "Unexpected view contract WASM hash");
		if (n !== void 0) {
			if (!(n instanceof Uint8Array) || !n.length) throw new Y("INVALID", "View contract WASM missing");
			this.viewWasm = Uint8Array.from(n);
		}
		this.client = i, this.connect = a, this.timeoutMs = o;
	}
	hashFor(e) {
		return e === "view" ? this.viewWasmHash : this.wasmHash;
	}
	codeFor(e) {
		if (e === "view") {
			if (!this.viewWasm) throw new Y("UNSUPPORTED", "View contract WASM missing");
			return {
				wasm: this.viewWasm,
				wasmHash: this.viewWasmHash
			};
		}
		return {
			wasm: this.wasm,
			wasmHash: this.wasmHash
		};
	}
	async rawClient() {
		if (this.client) {
			let e = this.client.ws;
			if (!e || e.readyState === void 0 || e.readyState === 1) return this.client;
			this.resetClient();
		}
		if (!this.connect) throw new Y("OFFLINE", "No Freenet connection");
		return this.client = await this.connect(), this.client;
	}
	resetClient() {
		let e = this.client;
		this.client = null;
		try {
			e?.ws?.close();
		} catch {}
	}
	serialize(e, t) {
		let n = (n) => new Promise((r, i) => {
			let a = !1, o = (e, n) => {
				a || (a = !0, clearTimeout(c), t?.removeEventListener?.("abort", s), e ? i(e instanceof Y ? e : this.classify(e)) : r(n));
			}, s = () => {
				this.resetClient(), o(new Y("OFFLINE", "Request cancelled"));
			}, c = setTimeout(() => {
				this.resetClient(), o(new Y("TIMEOUT", "Freenet request timed out"));
			}, this.timeoutMs);
			t?.addEventListener?.("abort", s, { once: !0 }), Promise.resolve().then(() => e(n)).then((e) => o(null, e), (e) => {
				/timeout|disconnect|closed/i.test(String(e?.message || e)) && this.resetClient(), o(e);
			});
		}), r = async () => {
			if (t?.aborted) throw new Y("OFFLINE", "Request cancelled");
			for (let e = !1;; e = !0) {
				let r = await this.rawClient();
				try {
					return await n(r);
				} catch (n) {
					if (e || t?.aborted || !/closed|disconnect/i.test(String(n?.message || n))) throw n;
				}
			}
		}, i = this.queue.then(r, r);
		return this.queue = i.catch(() => {}), i;
	}
	classify(e) {
		if (e instanceof Y) return e;
		let t = String(e?.message || e);
		return /not found|missing contract|unknown contract|parameters not found|not hosted|could not get the contract|no fetch was started/i.test(t) ? new Y("NOT_FOUND", "Contract not found") : /timeout/i.test(t) ? new Y("TIMEOUT", "Freenet request timed out") : /disconnect|closed|connect/i.test(t) ? new Y("OFFLINE", t) : (/invalid|verification|hash|reject/i.test(t), new Y("INVALID", t));
	}
	contractKey(e) {
		return o4(e, this.hashFor(f6(e).kind));
	}
	async get(e, t) {
		let n = f6(e).kind, r = this.hashFor(n), i = this.contractKey(e), a = await Promise.resolve().then(() => /* @__PURE__ */ u(nh(), 1)), o = new a.ContractKey(Array.from(i), Array.from(r));
		try {
			let n = await this.serialize((e) => e.get(new a.GetRequest(o, !1, !1)), t);
			this.stats.gets++;
			let r = n?.state, i = r instanceof Uint8Array ? Uint8Array.from(r) : Uint8Array.from(r || []);
			return i.length ? (nx(f6(e), i), i) : null;
		} catch (e) {
			if (e instanceof Y && e.code === "NOT_FOUND") return null;
			throw e;
		}
	}
	async putRaw(e, t, n) {
		let r = await Promise.resolve().then(() => /* @__PURE__ */ u(nh(), 1)), { ContractCodeT: i } = await Promise.resolve().then(() => /* @__PURE__ */ u(_m(), 1)), { RelatedContractsT: a } = await Promise.resolve().then(() => /* @__PURE__ */ u(up(), 1)), { wasm: o, wasmHash: s } = this.codeFor(f6(t).kind), c = o4(t, s), l = new r.ContractKey(Array.from(c), Array.from(s)), d = new i(Array.from(o), Array.from(s)), f = new r.WasmContractV1(d, Array.from(t), l), p = new r.ContractContainer(r.ContractType.WasmContractV1, f), m = await e.put(new r.PutRequest(p, Array.from(n), new a([]), !0));
		if (m && m.key) {
			let e = typeof m.key.bytes == "function" ? m.key.bytes() : m.key.instance?.data;
			if (e && _2(e) !== _2(c)) throw new Y("INVALID", "Unexpected Freenet contract key");
		}
		return this.stats.puts++, { key: _2(c) };
	}
	async put(e, t, n) {
		return nx(f6(e), t), this.serialize(async (r) => {
			if (!n?.create) try {
				return await this.updateRaw(r, e, t);
			} catch (e) {
				if (!(e instanceof Y && e.code === "NOT_FOUND")) {
					let t = e instanceof Y ? e : this.classify(e);
					if (t.code !== "NOT_FOUND") throw t;
				}
			}
			try {
				return await this.putRaw(r, e, t);
			} catch (n) {
				try {
					return await this.updateRaw(r, e, t);
				} catch {
					throw n;
				}
			}
		});
	}
	async updateRaw(e, t, n) {
		this.stats.updates++;
		let r = await Promise.resolve().then(() => /* @__PURE__ */ u(nh(), 1)), i = f6(t).kind, a = this.hashFor(i), o = this.contractKey(t), s = new r.ContractKey(Array.from(o), Array.from(a)), c = new r.UpdateData(r.UpdateDataType.StateUpdate, new r.StateUpdate(Array.from(n))), l = new r.UpdateRequest(s, c);
		return await e.update(l), { key: _2(o) };
	}
	async update(e, t, n) {
		return nx(f6(e), t), this.serialize(async (n) => this.updateRaw(n, e, t), n);
	}
	reset() {
		this.resetClient();
	}
};
function gx() {
	let e = [];
	for (let t = 0; t < 256; t++) e.push(t.toString(16).padStart(2, "0"));
	return e;
}
// ../protocol/src/social.ts
function _x(e = 10) {
	if (!Number.isInteger(e) || e < 1 || e > 64) throw new Y("INVALID", "Invalid prekey bundle size");
	return e;
}
var e5 = class {
	transport;
	voteRevisions = /* @__PURE__ */ new Map();
	constructor(e) {
		this.transport = e;
	}
	async read(e) {
		let t = await this.transport.get(e);
		return t ? nx(f6(e), t) : null;
	}
	async readBytes(e) {
		let t = await this.transport.get(e);
		return t ? (nx(f6(e), t), t) : null;
	}
	async write(e, t, n) {
		try {
			await this.transport.put(e, t, n);
		} catch (n) {
			if (n instanceof Y && n.code === "OFFLINE") throw n;
			try {
				await this.transport.update(e, t);
			} catch {
				throw n;
			}
		}
	}
	async putDocument(e, t, n) {
		let r = f6(e), i = o2(t);
		return nx(r, i), await this.write(e, i, n), {
			params: e,
			bytes: i,
			state: t
		};
	}
	async putRecord(e, t, n) {
		let r = f6(e);
		tx(r, {
			version: 1,
			kind: r.kind,
			records: [t]
		});
		let i = o2({
			version: 1,
			kind: r.kind,
			records: [t]
		});
		return await this.write(e, i, n), {
			params: e,
			bytes: i,
			record: t
		};
	}
	async publishIdentity(e, t) {
		let n = X.identity(e.publicKeyHex), r = sx(n, t, e);
		return this.putDocument(n, r);
	}
	async updateIdentity(e, t = {}) {
		let n = t.root ?? e.publicKeyHex, r = X.identity(n), i = await this.read(r);
		if (!i) throw new Y("NOT_FOUND", "Identity not found");
		let a = t.signer ?? e.publicKeyHex, o = {
			username: t.username ?? i.username,
			displayName: t.displayName ?? i.displayName,
			bio: t.bio ?? i.bio,
			links: t.links ?? i.links,
			devices: t.devices ?? i.devices,
			deviceEpoch: t.deviceEpoch ?? i.deviceEpoch,
			revision: i.revision + 1,
			signer: a
		};
		i.avatar !== void 0 && (o.avatar = i.avatar), t.avatar !== void 0 && (o.avatar = t.avatar), i.banner !== void 0 && (o.banner = i.banner), t.banner !== void 0 && (o.banner = t.banner);
		let s = sx(r, o, e);
		return this.putDocument(r, s);
	}
	async readIdentity(e) {
		return this.read(X.identity(e));
	}
	async grantDevice(e, t, n) {
		if (e.publicKeyHex !== t) throw new Y("INVALID", "Device grants must be signed by the root identity key");
		let r = X.identity(t), i = await this.read(r);
		if (!i) throw new Y("NOT_FOUND", "Identity not found");
		let a = i.deviceEpoch + 1, o = [.../* @__PURE__ */ new Set([...i.devices.map((e) => e.key), n])].sort().map((n) => ox(e.secretKey, t, n, a)), s = {
			username: i.username,
			displayName: i.displayName,
			bio: i.bio,
			links: i.links,
			devices: o,
			deviceEpoch: a,
			revision: i.revision + 1,
			signer: t
		};
		i.avatar !== void 0 && (s.avatar = i.avatar), i.banner !== void 0 && (s.banner = i.banner);
		let c = sx(r, s, e);
		return this.putDocument(r, c);
	}
	async revokeDevice(e, t, n) {
		if (e.publicKeyHex !== t) throw new Y("INVALID", "Device revocation must be signed by the root identity key");
		let r = X.identity(t), i = await this.read(r);
		if (!i) throw new Y("NOT_FOUND", "Identity not found");
		let a = i.deviceEpoch + 1, o = i.devices.map((e) => e.key).filter((e) => e !== n).sort().map((n) => ox(e.secretKey, t, n, a)), s = {
			username: i.username,
			displayName: i.displayName,
			bio: i.bio,
			links: i.links,
			devices: o,
			deviceEpoch: a,
			revision: i.revision + 1,
			signer: t
		};
		i.avatar !== void 0 && (s.avatar = i.avatar), i.banner !== void 0 && (s.banner = i.banner);
		let c = sx(r, s, e);
		return this.putDocument(r, c);
	}
	async claimHandle(e, t, n = 1) {
		let r = X.handle(e), i = ux(r, { revision: n }, t);
		return this.putRecord(r, i);
	}
	async resolveHandle(e, t) {
		let n = await this.read(X.handle(e));
		return n ? function(e, t) {
			let n = t, r;
			if (t && t.includes("~")) {
				let e = t.lastIndexOf("~");
				n = t.slice(0, e), r = t.slice(e + 1);
			}
			let i = e.filter((e) => !(n && e.handle !== n || r && !e.owner.startsWith(r)));
			return i.length ? (i.sort((e, t) => {
				let n = t.revision - e.revision;
				if (n) return n;
				let r = e.owner, i = t.owner;
				return r < i ? -1 : +(r > i);
			}), i[0]) : null;
		}(n.records, t) : null;
	}
	async publishPost(e, t, { postId: n = _6(), params: r } = {}) {
		let i = r ?? X.post(e.publicKeyHex, n), a = lx(i, t, e);
		return {
			...await this.putDocument(i, a, r ? void 0 : { create: !0 }),
			postId: n
		};
	}
	async updatePost(e, t, n, { params: r } = {}) {
		let i = r ?? X.post(e.publicKeyHex, t), a = await this.read(i);
		if (!a) throw new Y("NOT_FOUND", "Post not found");
		let o = function(e, t, n, r) {
			let i = Date.now(), a = {
				title: n.title ?? t.title,
				description: n.description ?? t.description,
				tags: n.tags ?? t.tags,
				items: n.items ?? t.items,
				visibility: n.visibility ?? t.visibility,
				status: n.status ?? t.status,
				createdAt: t.createdAt,
				updatedAt: n.updatedAt ?? Math.max(i, t.updatedAt),
				revision: t.revision + 1
			};
			return n.contentWarning === void 0 ? u2(t, "contentWarning") && (a.contentWarning = t.contentWarning) : a.contentWarning = n.contentWarning, lx(e, a, r);
		}(i, a, n, e);
		return this.putDocument(i, o);
	}
	async deletePost(e, t) {
		return this.updatePost(e, t, { status: "deleted" });
	}
	async readPost(e, t, n) {
		return this.read(n ?? X.post(e, t));
	}
	async appendJournal(e, t, n) {
		let r = X.journal(e.publicKeyHex, t), i = {
			...n,
			sequence: n.sequence ?? 1
		};
		if (!n.sequence) {
			let e = await this.read(r), t = e ? e.records : [];
			i = {
				...n,
				sequence: t.length + 1
			};
		}
		let a = function(e, t, n) {
			let r = f6(e);
			if (r.kind !== "journal") throw new Y("INVALID", "Expected journal params");
			return ix(r, ax({
				authorId: r.args[0],
				eventId: t.eventId ?? _6(),
				type: t.type,
				target: t.target,
				timestamp: t.timestamp ?? Date.now(),
				sequence: t.sequence
			}, n, p3.journalEntry));
		}(r, i, e);
		return this.putRecord(r, a);
	}
	async readJournal(e, t) {
		let n = await this.read(X.journal(e, t));
		return n ? n.records : [];
	}
	async addComment(e, t, n, r) {
		let i = eb(t, r), a = dx(i, {
			...n,
			postId: t
		}, e);
		return this.putRecord(i, a);
	}
	async editComment(e, t, n, r, i) {
		let a = eb(t, i), o = await this.read(a), s = (o ? o.records : []).find((t) => t.authorId === e.publicKeyHex && t.commentId === n);
		if (!s) throw new Y("NOT_FOUND", "Comment not found on this page");
		let c = r.deleted ?? !!s.deleted, l = dx(a, {
			commentId: n,
			postId: t,
			parentId: s.parentId,
			content: c ? "" : r.content ?? s.content,
			attachment: r.attachment ?? s.attachment,
			createdAt: s.createdAt,
			updatedAt: Date.now(),
			revision: s.revision + 1,
			deleted: c
		}, e);
		return this.putRecord(a, l);
	}
	async readCommentPage(e, t) {
		let n = await this.read(eb(e, t));
		return n ? n.records : [];
	}
	async castVote(e, t, n, r, i = {}) {
		let a = nb(t, e.publicKeyHex), o = `${t}:${e.publicKeyHex}`, s = this.voteRevisions.get(o) ?? 0, c = r ?? s + 1;
		this.voteRevisions.set(o, Math.max(s, c));
		let l = function(e, t, n) {
			let r = f6(e);
			if (r.kind !== "vote") throw new Y("INVALID", "Expected vote params");
			if (t.targetId !== r.args[0]) throw new Y("INVALID", "Vote targetId does not match bucket params");
			return ix(r, ax({
				targetId: t.targetId,
				voterId: n.publicKeyHex,
				value: t.value,
				revision: t.revision ?? 1
			}, n, p3.vote));
		}(a, {
			targetId: t,
			value: n,
			revision: c
		}, e);
		return {
			...await this.putRecord(a, l, i),
			revision: c
		};
	}
	async readVoteBucket(e, t) {
		let n = await this.read(nb(e, t)), r = n ? n.records : [], i = `${e}:${t}`, a = this.voteRevisions.get(i) ?? 0;
		for (let e of r) typeof e.revision == "number" && e.revision > a && (a = e.revision);
		return a && this.voteRevisions.set(i, a), r;
	}
	async readAllVotes(e) {
		let t = [];
		for (let n of gx()) {
			let r = await this.read(X.vote(e, n));
			r && t.push(...r.records);
		}
		return t;
	}
	async readVoteTally(e) {
		return (
		// ../protocol/src/projections.ts
		function(e) {
			let t = /* @__PURE__ */ new Map();
			for (let n of e) {
				let e = n.voterId, r = t.get(e);
				(!r || n.revision > r.revision || n.revision === r.revision && JSON.stringify(n) > JSON.stringify(r)) && t.set(e, n);
			}
			let n = 0, r = 0;
			for (let e of t.values()) e.value === 1 ? n++ : e.value === -1 && r++;
			return {
				up: n,
				down: r,
				net: n - r,
				voters: t.size
			};
		})(await this.readAllVotes(e));
	}
	async recordView(e, t, n = {}) {
		let r = n.viewId ?? _6(), i = n.params ?? X.view(t, n.epoch ?? 0, rb(r), n.segment ?? "00001"), a = fx(i, {
			viewId: r,
			postId: t,
			viewedAt: n.viewedAt,
			revision: n.revision
		}, e);
		return {
			...await this.putRecord(i, a),
			viewId: r
		};
	}
	async readViewsPage(e, t = {}) {
		let n = await this.read(ab(e, t));
		return n ? n.records : [];
	}
	async readAllViews(e, t = {}) {
		let n = t.epoch ?? 0, r = t.maxSegments ?? 8, i = d3.view - 32768, a = /* @__PURE__ */ new Map();
		for (let t of ib()) for (let o = 1; o <= r; o++) {
			let r = ab(e, {
				epoch: n,
				shard: t,
				segment: String(o).padStart(5, "0")
			}), s = await this.readBytes(r);
			if (!s) break;
			let c = nx(f6(r), s);
			for (let e of c.records) {
				let t = String(e.viewId), n = a.get(t);
				(!n || e.revision > n.revision || e.revision === n.revision && o2(e).join(",") > o2(n).join(",")) && a.set(t, e);
			}
			if (s.length < i) break;
		}
		return [...a.values()];
	}
	async readViewCount(e) {
		return function(e) {
			let t = /* @__PURE__ */ new Map();
			for (let n of e) {
				if (typeof n.viewId != "string") continue;
				let e = t.get(n.viewId);
				(!e || n.revision > e.revision || n.revision === e.revision && JSON.stringify(n) > JSON.stringify(e)) && t.set(n.viewId, n);
			}
			let n = /* @__PURE__ */ new Set();
			for (let e of t.values()) typeof e.viewerId == "string" && n.add(e.viewerId);
			return {
				count: t.size,
				viewers: n.size
			};
		}(await this.readAllViews(e));
	}
	async publishCollection(e, t, n) {
		let r = X.collection(e.publicKeyHex, t), i = function(e, t, n) {
			let r = f6(e);
			if (r.kind !== "collection") throw new Y("INVALID", "Expected collection params");
			let [i, a] = r.args, o = t.visibility ?? "public", s = [...t.entries ?? []], c = o === "private" ? s : s.sort((e, t) => e.position < t.position ? -1 : e.position > t.position ? 1 : e.postId < t.postId ? -1 : +(e.postId > t.postId)), l = {
				version: 1,
				collectionId: a,
				owner: i,
				name: o === "private" ? "" : t.name ?? "",
				visibility: o,
				entries: o === "private" ? [] : c,
				revision: t.revision ?? 1
			};
			return t.description !== void 0 && o !== "private" && (l.description = t.description), o === "private" && (l.encrypted = function(e, t, n, r) {
				let i = tt(12), a = function(e) {
					return ui(fa, e, r4(h2.encode("fimgur.private-collection.salt.v1")), h2.encode("Fimgur/v1/private-collection"), 32);
				}(e), o = h2.encode(`fimgur.collection.private.v1
${t}
${n}`), s = h2.encode(a2(r)), c = ii(a, i, o).encrypt(s);
				return {
					alg: "aes-256-gcm",
					nonce: t4(i),
					ciphertext: t4(c)
				};
			}(n.secretKey, i, a, {
				name: t.name ?? "",
				...t.description === void 0 ? {} : { description: t.description },
				entries: c
			})), rx(r, l, n, u3.collection);
		}(r, n, e);
		return this.putDocument(r, i);
	}
	async readCollection(e, t) {
		return this.read(X.collection(e, t));
	}
	async setSocialEdge(e, t, n) {
		let r = t.relation ?? "follow", i = sb(e.publicKeyHex, t.targetType, t.targetId, r), a = n ?? t.revision;
		if (a === void 0) {
			let e = await this.read(i), n = e ? e.records : [], o = `${r}/${t.targetType}/${t.targetId}`, s = n.find((e) => `${e.relation}/${e.targetType}/${e.targetId}` === o);
			a = s ? s.revision + 1 : 1;
		}
		let o = function(e, t, n) {
			let r = f6(e);
			if (r.kind !== "social") throw new Y("INVALID", "Expected social params");
			let i = r.args[0], a = t.relation ?? "follow";
			if (r.args[1] !== ob(t.targetType, t.targetId, a)) throw new Y("INVALID", "Social edge target does not match shard params");
			return ix(r, ax({
				userId: i,
				relation: a,
				targetType: t.targetType,
				targetId: t.targetId,
				active: t.active,
				revision: t.revision ?? 1
			}, n, p3.socialEdge));
		}(i, {
			...t,
			relation: r,
			revision: a
		}, e);
		return {
			...await this.putRecord(i, o),
			revision: a
		};
	}
	async readSocialEdges(e, t, n, r = "follow") {
		let i = await this.read(sb(e, t, n, r));
		return i ? i.records : [];
	}
	async publishDiscoveryIndex(e, t, n) {
		let r = f6(t);
		if (r.kind !== "discovery") throw new Y("INVALID", "Expected discovery params");
		if (r.args[1] !== e.publicKeyHex) throw new Y("INVALID", "Discovery publisher key mismatch");
		let i = function(e, t, n) {
			let r = f6(e);
			if (r.kind !== "discovery") throw new Y("INVALID", "Expected discovery params");
			let [i, a, o, s] = r.args;
			return rx(r, {
				version: 1,
				index: i,
				publisher: a,
				bucket: o,
				shard: s,
				entries: [...t.entries].map((e) => {
					let t = {
						postId: e.postId,
						authorId: e.authorId,
						title: e.title,
						tags: cx(e.tags),
						createdAt: e.createdAt,
						postRevision: e.postRevision,
						scoreEstimate: e.scoreEstimate
					};
					return e.thumbnail !== void 0 && (t.thumbnail = e.thumbnail), t;
				}).sort((e, t) => {
					let n = `${e.authorId}/${e.postId}`, r = `${t.authorId}/${t.postId}`;
					return n < r ? -1 : +(n > r);
				}),
				revision: t.revision ?? 1
			}, n, u3.discovery);
		}(t, n, e);
		return this.putDocument(t, i);
	}
	async readDiscoveryIndex(e) {
		return this.read(e);
	}
	async publishPublicFeedEntry(e, t) {
		let n = t.authorId ?? e.publicKeyHex, r = X.publicFeed(m6(t.createdAt), h6(n)), i = function(e, t, n) {
			let r = f6(e);
			if (r.kind !== "public-feed") throw new Y("INVALID", "Expected public-feed params");
			let [i, a] = r.args, o = {
				day: i,
				shard: a,
				postId: t.postId,
				authorId: t.authorId ?? n.publicKeyHex,
				title: t.title,
				tags: cx(t.tags),
				createdAt: t.createdAt,
				postRevision: t.postRevision,
				deleted: t.deleted ?? !1,
				revision: t.revision ?? 1
			};
			return t.thumbnail !== void 0 && (o.thumbnail = t.thumbnail), ix(r, ax(o, n, p3.publicFeedEntry));
		}(r, {
			...t,
			authorId: n
		}, e);
		return this.putRecord(r, i);
	}
	async readPublicFeedShard(e, t) {
		let n = await this.read(X.publicFeed(e, t));
		return n ? n.records : [];
	}
	async readPublicFeedDay(e, t = {}) {
		let n = [];
		for (let r of g6()) try {
			let t = await this.read(X.publicFeed(e, r));
			t && n.push(...t.records);
		} catch (e) {
			if (!t.tolerateErrors) throw e;
		}
		return n;
	}
	async sendNotification(e, t, n) {
		let r = X.notification(n.recipientId, t), i = function(e, t, n) {
			let r = f6(e);
			if (r.kind !== "notification") throw new Y("INVALID", "Expected notification params");
			if (t.recipientId !== r.args[0]) throw new Y("INVALID", "Notification recipient mismatch");
			return ix(r, ax({
				eventId: t.eventId ?? _6(),
				recipientId: t.recipientId,
				senderId: n.publicKeyHex,
				type: t.type,
				targetId: t.targetId,
				createdAt: t.createdAt ?? Date.now(),
				revision: t.revision ?? 1
			}, n, p3.notification));
		}(r, n, e);
		return this.putRecord(r, i);
	}
	async readNotifications(e, t) {
		let n = await this.read(X.notification(e, t));
		return n ? n.records : [];
	}
	async publishPrekeyBundle(e, t, n = {}) {
		let r = _x(n.bundleSize), i = await this.readPrekeyRecord(e.publicKeyHex), a = (typeof i?.revision == "number" ? i.revision : 0) + 1, o = t3(e, {
			spk: r3(t, "spk"),
			otks: Array.from({ length: r }, () => r3(t, "otk")),
			createdAt: n.createdAt ?? Date.now(),
			revision: a
		}), s = X.private(e.publicKeyHex, m2), c = mx(s, o, e);
		return await this.putRecord(s, c), {
			bundle: o,
			record: c,
			published: !0
		};
	}
	async ensurePrekeyBundle(e, t, n = {}) {
		let r = _x(n.bundleSize), i = await this.readPrekeyRecord(e.publicKeyHex), a = null;
		if (i) try {
			let t = n3(i.ciphertext);
			t.identity === e.publicKeyHex && t.revision === i.revision && (a = t);
		} catch {
			a = null;
		}
		let o = a ? t.get(m4(a.spk.id, "spk")) : void 0;
		if (!n.force && a && i && o && o.length === 32) {
			let o = a.otks.filter((e) => {
				let n = t.get(m4(e.id, "otk"));
				return !!n && n.length === 32;
			});
			if (o.length === a.otks.length && o.length >= r) return {
				bundle: a,
				record: i,
				published: !1
			};
			let s = o.slice(0, r), c = Array.from({ length: r - s.length }, () => r3(t, "otk")), l = t3(e, {
				spk: a.spk,
				otks: [...s, ...c],
				createdAt: n.createdAt ?? Date.now(),
				revision: a.revision + 1
			}), u = X.private(e.publicKeyHex, m2), d = mx(u, l, e);
			return await this.putRecord(u, d), {
				bundle: l,
				record: d,
				published: !0
			};
		}
		return this.publishPrekeyBundle(e, t, n);
	}
	async readPrekeyBundle(e) {
		let t = await this.readPrekeyRecord(e);
		if (!t) return null;
		try {
			let n = n3(t.ciphertext);
			return n.identity !== e || n.revision !== t.revision ? null : n;
		} catch {
			return null;
		}
	}
	async readPrekeyRecord(e) {
		try {
			let t = await this.read(X.private(e, m2));
			return t ? t.records.find((t) => t.messageId === "prekey:bundle" && t.senderId === e && t.recipientId === e) ?? null : null;
		} catch {
			return null;
		}
	}
	async sendPrivateMessage(e, t, n, r = {}) {
		let i = X.private(n.recipientId, t);
		if (r.prekeyBundle) {
			let t = n.messageId ?? _6(), a = n.ciphertext ?? (() => {
				if (typeof n.plaintext != "string") throw new Y("INVALID", "Missing private message plaintext");
				return function(e, t, n, r, i, a) {
					let o = e3(a);
					if (o.identity !== n) throw new Y("INVALID", "Prekey bundle identity mismatch");
					let s = n4(o.spk.pub), c = o.otks.length > 0 ? o.otks[r4(h2.encode(`otk:${t}:${r}`))[0] % o.otks.length] : void 0, l = c ? n4(c.pub) : void 0, u = oy.utils.randomSecretKey(), d = oy.getPublicKey(u), f = ay.utils.toMontgomerySecret(e), p = [oy.getSharedSecret(u, s)];
					l && p.push(oy.getSharedSecret(u, l)), p.push(oy.getSharedSecret(f, s));
					let m = o.spk.id, h = c?.id, g = i3(t, n, r, m, h, p), _ = tt(12), v = t4(d), y = ii(g, _, a3(t, n, r, m, h, v)).encrypt(h2.encode(i)), b = {
						v: 2,
						spkId: m,
						...h ? { otkId: h } : {},
						epk: v,
						nonce: t4(_),
						ct: t4(y)
					};
					return t4(a4(f4, h2.encode(JSON.stringify(b))));
				}(e.secretKey, e.publicKeyHex, n.recipientId, t, n.plaintext, r.prekeyBundle);
			})(), o = px(i, {
				...n,
				messageId: t,
				ciphertext: a
			}, e);
			return this.putRecord(i, o);
		}
		let a = px(i, n, e);
		return this.putRecord(i, a);
	}
	async sendForwardSecretPrivateMessage(e, t, n) {
		let r = n.messageId ?? _6(), i = await this.readPrekeyBundle(n.recipientId);
		return i ? this.sendPrivateMessage(e, t, {
			...n,
			messageId: r
		}, { prekeyBundle: i }) : this.sendPrivateMessage(e, t, {
			...n,
			messageId: r
		});
	}
	decryptInboxRecords(e, t, n, r, i) {
		let a = [];
		for (let o of n) if (o.messageId !== "prekey:bundle" || o.senderId !== t || o.recipientId !== t) {
			if (o3(o.ciphertext)) {
				if (!r) continue;
				try {
					let t = s3(e.secretKey, o, r, { consume: !1 });
					t.consumedOtkId && i.add(t.consumedOtkId), a.push({
						record: o,
						plaintext: t.plaintext
					});
				} catch {}
			} else a.push({
				record: o,
				plaintext: p4(e.secretKey, o)
			});
		}
		return a;
	}
	async finishConsumedPrekeys(e, t, n, r) {
		if (n && e.publicKeyHex === t && r.size !== 0) {
			for (let e of r) n.delete(m4(e, "otk"));
			try {
				await this.ensurePrekeyBundle(e, n);
			} catch {}
		}
	}
	async readPrivateInbox(e, t, n, r = {}) {
		return (await this.readPrivateInboxSegments(e, t, [n], r)).items;
	}
	async readPrivateInboxSegments(e, t, n, r = {}) {
		let i = r.prekeyStore, a = /* @__PURE__ */ new Set(), o = [], s = [];
		for (let r of n) {
			let n;
			try {
				n = await this.read(X.private(t, r));
			} catch {
				continue;
			}
			if (!n) continue;
			let c = this.decryptInboxRecords(e, t, n.records, i, a);
			c.length && (s.push(r), o.push(...c));
		}
		return await this.finishConsumedPrekeys(e, t, i, a), {
			items: o,
			segmentsWithMessages: s
		};
	}
	async putModerationRecord(e, t, n) {
		let r = X.moderation(t), i = function(e, t, n) {
			let r = f6(e);
			if (r.kind !== "moderation") throw new Y("INVALID", "Expected moderation params");
			let i = {
				recordId: t.recordId ?? _6(),
				actorId: n.publicKeyHex,
				kind: t.kind,
				targetId: t.targetId,
				revision: t.revision ?? 1,
				createdAt: t.createdAt ?? Date.now()
			};
			return t.label !== void 0 && (i.label = t.label), t.reason !== void 0 && (i.reason = t.reason), t.action !== void 0 && (i.action = t.action), ix(r, ax(i, n, p3.moderationRecord));
		}(r, n, e);
		return this.putRecord(r, i);
	}
	async readModeration(e) {
		let t = await this.read(X.moderation(e));
		return t ? t.records : [];
	}
	async publishRelease(e, t, n) {
		let r = X.release(t, e.publicKeyHex), i = function(e, t, n) {
			let r = f6(e);
			if (r.kind !== "release") throw new Y("INVALID", "Expected release params");
			let [i, a] = r.args, o = [...t.migrations ?? []].sort((e, t) => e.from - t.from);
			return rx(r, {
				version: 1,
				protocol: i,
				authority: a,
				currentVersion: t.currentVersion,
				wasmHash: t.wasmHash,
				migrations: o,
				revision: t.revision ?? 1
			}, n, u3.release);
		}(r, n, e);
		return this.putDocument(r, i);
	}
	async readRelease(e, t) {
		return this.read(X.release(e, t));
	}
};
up(), _m();
var t5 = new TextEncoder();
new TextDecoder(), Array.from(A(t5.encode("fimgur.user.vault.cipher.v1"))), Array.from(A(t5.encode("fimgur.user.vault.nonce.v1")).slice(0, 24));
// ../contract-artifacts/dist/freeimg-media-object.wasm
var n5 = /* @__PURE__ */ n({ default: () => i5 }), r5, i5, a5 = e((() => {
	r5 = atob("AGFzbQEAAAABxgEcYAN/f38BfmABfwF/YAN/f38Bf2ACf38Bf2ACf38AYAF/AGACfn4Bf2ADfn5+AX5gBH9/f38AYAJ+fgF+YAN/f38AYAR/f39/AX9gAABgBX9/f39/AGAHf39/f39/fwF/YAF/AX5gAn9+AGACf38BfmABfgBgBn9/f39/fwBgCH9/f39/f39/AGAHf39/f39/fwBgBH98f38Bf2AFf39/f38Bf2AGf39/f39/AX9gAAF/YAl/f39/f39+fn4AYAV/fn5+fgACKwETZnJlZW5ldF9jb250cmFjdF9pbxNfX2ZybnRfX2ZpbGxfYnVmZmVyAAYD1ALSAgUFBQUFBAcECAcIBwgJCgUKBQIKBwkHBwMKCwMMCgoICA0DAwEFBAgEBAQEBAoKCgoBDQUIBQUIAQAACgUFBQMDDggDAwMDCA8DBAUDAwQDAwMEBBARBAQBBQUNBAUKBAQSBQUFCAMDAwMDAwMEBAQEAwMPEAQDBQQEBAQDDAIIDQoKCAQEBAMTAwMDCgoTDQoKBAUIDQoFDRMNAwMFBAQKBBAEAQMDAwENAwMDAgMCAgMNCgEBDQUFBQUFBRMNBAQDAwEMCgULBAQFAwQEBAEFAwUEBAMDAgQEBAMEBAQCAwoDAwMECAEFDAoECAQFBAwCCgMDAgMDAg0UEwoNDRUDFggIFgMDCwoIAQEIAQEBAQoCFwECAwgYAxcCFxcOBQICAw0NAwMFCgMDAwgZGgMKAwMDAwMKAwMCAwMDAwMDAwMDBQMDAwUDAgMDAwEBAgIbBAUBcAFWVgUDAQARBgkBfwFBgIDAAAsHeAcGbWVtb3J5AgAPZ2V0X3N0YXRlX2RlbHRhABUPc3VtbWFyaXplX3N0YXRlABYMdXBkYXRlX3N0YXRlABcOdmFsaWRhdGVfc3RhdGUAGBdfX2ZybnRfX2luaXRpYXRlX2J1ZmZlcgBJDV9fZnJudF9zZXRfaWQAYgmlAQEAQQELVXMkI68BMjs6owJKnQGrAVm+AmN9d4oB5AGyAZwBiwGMAZgB+AH0AaABogGfAaEBhgKnAagB5QG0AskCvAKsAcsC4wHBAq4BrQGxAcAB0gG4AdgB1wHgAdwB2wHZAdoBuQHWAd4B3QHfAdUB1AHvAe4B9wHpAfYB9QH5AaoChwKrAqYCpwK4Ar8CuwKTArUC0ALNAs8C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AAwHCyALIAggCfwKAAALIARBhAFqEIGAgIAAIAQgCTYCjAEgBCALNgKIASAEIAw2AoQBCyAFQThqIQUgCkFIaiIKRQ0CDAALCyAJIAQoAjgQ7IGAgAAACyAEKAKEASEJCwJAIAlBf0YNACAEIAQoAowBNgKYASAEIAQpAoQBNwOQASAEQTBqIARBkAFqEIaBgIAAIAAgBEEwahDXgICAAAwBCyAAQv////8fNwIACyADEIOAgIAAIAIQgYCAgAAgARCBgICAACAEQaABaiSAgICAAAvqBQEDfyOAgICAAEGgAWsiAySAgICAACADQYABaiAAEPWAgIAAAkACQCADKAKAAUUNACADIAMpA5ABNwNYIAMgAykDiAE3A1AgA0HQAGoQ9ICAgAAhAAwBCyADIAMoAowBNgJYIAMgAykChAE3A1AgA0EIaiADQdAAahDhgICAACADQYABaiABEPWAgIAAAkACQAJAIAMoAoABQQFHDQAgAyADKQOQATcDWCADIAMpA4gBNwNQIANB0ABqEPSAgIAAIQAMAQsgAyADKAKMATYCWCADIAMpAoQBNwNQIANBFGogA0HQAGoQhoGAgAAgA0GAAWogAhD1gICAAAJAAkAgAygCgAFBAUcNACADIAMpA5ABNwNYIAMgAykDiAE3A1AgA0HQAGoQ9ICAgAAhAAwBCyADIAMoAowBNgIoIAMgAykChAE3AyAgAykCJCEAEP6AgIAAEP6AgIAAIAMgADcCcCADQYABaiADQfAAahDPgICAACADKAKEASEEIAMoAoABIgUNAiADIAQ2AnAgA0GBgICAADYCVCADIANB8ABqNgJQIANBhAFqQbmGwIAAIANB0ABqEPOBgIAAIANBADYCgAEgA0HQAGogA0GAAWoQ+YCAgAAgA0HQAGoQ9ICAgAAhACADQfAAahCFgICAACADQSBqEJSBgIAAIANBIGoQnoGAgAALIANBFGoQgYCAgAALIANBCGoQgYCAgAAMAQsgAyADKQOYATcDaCADIAMpA5ABNwNgIAMgAykDiAE3A1ggAyAENgJUIAMgBTYCUCADQTBqIANB0ABqEMuAgIAAIAMgAygCEDYCeCADIAMpAgg3A3AgAyADKAIcNgKIASADIAMpAhQ3A4ABIANB0ABqIANB8ABqIANBgAFqIANBMGoQi4CAgAAgA0GAAWogA0HQAGoQ9oCAgAAgA0GAAWoQ9ICAgAAhACADQSBqEJSBgIAAIANBIGoQnoGAgAALIANBoAFqJICAgIAAIAAL6wEBAn8jgICAgABB8ABrIgQkgICAgAAgBEEQaiABEOCAgIAAIARBHGogBCgCECAEKAIUEJSAgIAAAkACQCAEKAIcDQAgBEHIAGogBEEgakEo/AoAACAEQQhqIAIQhYGAgAAgBEHIAGogBCgCCCAEKAIMEJOAgIAAIQUCQCAEKAIcQQFHDQAgBEEcahCCgICAAAtBgICAgHhBgYCAgHggBRshBQwBCyAEQRxqEIKAgIAAQYGAgIB4IQULIABBfzYCACAAIAU2AgQgAxC/gICAACACEIGAgIAAIAEQgYCAgAAgBEHwAGokgICAgAALyQMBAX8jgICAgABB4ABrIgMkgICAgAAgA0EoaiAAEPWAgIAAAkACQCADKAIoRQ0AIAMgAykDODcDSCADIAMpAzA3A0AgA0HAAGoQ9ICAgAAhAAwBCyADIAMoAjQ2AkggAyADKQIsNwNAIANBBGogA0HAAGoQ4YCAgAAgA0EoaiABEPWAgIAAAkACQAJAIAMoAihBAUcNACADIAMpAzg3A0ggAyADKQMwNwNAIANBwABqEPSAgIAAIQAMAQsgAyADKAI0NgJIIAMgAykCLDcDQCADQRBqIANBwABqEIaBgIAAIANBKGogAhD1gICAACADKAIoQQFHDQEgAyADKQM4NwNIIAMgAykDMDcDQCADQcAAahD0gICAACEAIANBEGoQgYCAgAALIANBBGoQgYCAgAAMAQsgAyADKAI0NgJIIAMgAykCLDcDQCADQRxqIANBwABqEIaBgIAAIAMgAygCDDYCWCADIAMpAgQ3A1AgAyADKAIYNgIwIAMgAykCEDcDKCADQcAAaiADQdAAaiADQShqIANBHGoQjYCAgAAgA0EoaiADQcAAahD8gICAACADQShqEPSAgIAAIQALIANB4ABqJICAgIAAIAALrAQDAn8CfgN/I4CAgIAAQYABayIEJICAgIAAIARBGGogARDggICAACAEQcgAaiAEKAIYIAQoAhwQlICAgAAgBEHMAGohBQJAAkACQCAEKAJIQQFHDQAgBCAFKQIIIgY3AyggBCAFKQIAIgc3AyAgACAGNwIIIAAgBzcCAAwBCyAEQSBqIAVBKPwKAAAgBEHIAGogBEEgakEo/AoAACAEQRBqIAIQhYGAgAACQCAEQcgAaiAEKAIQIAQoAhQQk4CAgAANACAAQQM2AgAMAQsgBEEIaiADEIWBgIAAAkACQCAEKAIMQSBHDQAgBCgCCCIFKQAAIAQpAkiFIAVBCGopAAAgBEHIAGpBCGopAgCFhCAFQRBqKQAAIARByABqQRBqKQIAhSAFQRhqKQAAIARByABqQRhqKQIAhYSEUA0BCyAEIAIQhYGAgAAgBCgCACEIIARBIGogBCgCBCIFQQBBAUEBEKqBgIAAIAQoAiQhCSAEKAIgQQFGDQIgBEEANgJ8IAQgBCgCKCIKNgJ4IAQgCTYCdAJAIAVFDQACQCAFRQ0AIAogCCAF/AoAAAsgBCAFNgJ8CyAAQQRqIARB9ABqEIaBgIAAIABBfzYCAAwBCyAEQQA2AiggBEKAgICAEDcCICAAQQRqIARBIGoQhoGAgAAgAEF/NgIACyADEIGAgIAAIAIQgYCAgAAgARCBgICAACAEQYABaiSAgICAAA8LIAkgBCgCKBDsgYCAAAALsgIBAX8jgICAgABBwABrIgIkgICAgAAgAkEYaiAAEPWAgIAAAkACQCACKAIYRQ0AIAIgAikDKDcDOCACIAIpAyA3AzAgAkEwahD0gICAACEADAELIAIgAigCJDYCOCACIAIpAhw3AzAgAiACQTBqEOGAgIAAIAJBGGogARD1gICAAAJAIAIoAhhBAUcNACACIAIpAyg3AzggAiACKQMgNwMwIAJBMGoQ9ICAgAAhACACEIGAgIAADAELIAIgAigCJDYCOCACIAIpAhw3AzAgAkEMaiACQTBqEIaBgIAAIAIgAigCCDYCICACIAIpAgA3AxggAkEwaiACQRhqIAJBDGoQj4CAgAAgAkEYaiACQTBqEPuAgIAAIAJBGGoQ9ICAgAAhAAsgAkHAAGokgICAgAAgAAv0AgMCfwJ+AX8jgICAgABBkAFrIgMkgICAgAAgA0EIaiABEOCAgIAAIANB5ABqIAMoAgggAygCDBCUgICAACADQegAaiEEAkACQAJAIAMoAmRBAUcNACADIAQpAggiBTcDQCADIAQpAgAiBjcDOCAAIAU3AgggACAGNwIADAELIANBOGogBEEo/AoAACADQRBqIANBOGpBKPwKAAAgAyACEIWBgIAAAkAgA0EQaiADKAIAIAMoAgQQk4CAgAANACAAQQM2AgAMAQsgA0HkAGpBIEEAQQFBARCqgYCAACADKAJoIQcgAygCZEEBRg0BIAMoAmwiBCADKQIQNwAAIAQgAykCGDcACCAEIAMpAiA3ABAgBCADKQIoNwAYIAMgBDYCaCADIAc2AmQgA0EgNgJsIABBBGogA0HkAGoQhoGAgAAgAEF/NgIACyACEIGAgIAAIAEQgYCAgAAgA0GQAWokgICAgAAPCyAHIAMoAmwQ7IGAgAAAC5MBAQR/I4CAgIAAQRBrIgEkgICAgAAgASAAEN2AgIAAIAEoAgQhAiABKAIAIQMgAEEANgIIIABBBDYCACABQoCAgIDAADcCCCABQQhqEPiAgIAAIAAgACgCACIENgIMIAAgBDYCBAJAIAJFDQADQCADEISAgIAAIANBOGohAyACQX9qIgINAAsLIAFBEGokgICAgAALzwIBBn8jgICAgABBgAFrIgMkgICAgAAgA0HIAGogAkGkkgEgAkGkkgFJG0EAQQRBOBCqgYCAACADKAJMIQQCQCADKAJIQQFGDQAgA0EANgIUIAMgAygCUDYCECADIAQ2AgwCQAJAIAJFDQAgA0HIAGpBCGohBQNAIANByABqIAEQ04CAgAAgAygCTCEGAkAgAygCSCIHQX5HDQAgAEF/NgIAIAAgBjYCBCADQQxqEIOAgIAADAMLIANBGGogBUEw/AoAAAJAIAMoAhQiBCADKAIMRw0AIANBDGoQkoCAgAALIAMoAhAgBEE4bGoiCCAGNgIEIAggBzYCACAIQQhqIANBGGpBMPwKAAAgAyAEQQFqNgIUIAJBf2oiAg0ACwsgACADKAIUNgIIIAAgAykCDDcCAAsgA0GAAWokgICAgAAPCyAEIAMoAlAQ7IGAgAAAC1UBAX8jgICAgABBEGsiASSAgICAACABQQhqIAAgACgCAEEBQQRBOBCPgYCAAAJAIAEoAggiAEF/Rg0AIAAgASgCDBDsgYCAAAALIAFBEGokgICAgAAL4AgEA38DfgF/AX4jgICAgABBkANrIgMkgICAgABBACEEAkAgAiAAKAIgRw0AIANBOGoiBEEAQcEA/AsAIANCADcDMCADQQApA/ibwIAANwMoIANBACkD8JvAgAA3AyAgA0EAKQPom8CAADcDGCADQQApA+CbwIAANwMQAkACQCACQT9LDQAgBCACIAEgAkGAm8CAABCzgYCAAAwBCyADIAJBBnYiBa03AzAgA0EQaiABIAUQn4CAgAAgBCACQT9xIgUgASACQcD///8HcWogBUHwmsCAABCzgYCAACAFIQILIAMgAjoAeCADQYABaiADQRBqQfAA/AoAACADQgA3A4gCIANCADcDgAIgA0IANwP4ASADQgA3A/ABIANCADcDqAIgA0IANwOgAiADQgA3A5gCIANCADcDkAIgAykDoAEhBiADQagBaiIBIAMtAOgBIgJqIgVBgAE6AAAgAyACrSIHQjuGIAZCCYYiCCAHQgOGhCIHQoD+A4NCKIaEIAdCgID8B4NCGIYgB0KAgID4D4NCCIaEhCAGQgGGQoCAgPgPgyAGQg+IQoCA/AeDhCAGQh+IQoD+A4MgCEI4iISEhDcDsAIgA0GgAWohBAJAAkAgAkE/Rg0AAkAgAkE/cyIJRQ0AIAVBAWpBACAJ/AsACyACQThxQThGDQAgA0HgAWpBCCADQbACakEIQZCbwIAAELOBgIAAIANBgAFqIAFBARCfgICAAAwBCyADQYABaiABQQEQn4CAgAAgA0HIAmpBAEHAAPwLACADQYADakEIIANBsAJqQQhBoJvAgAAQs4GAgAAgA0GAAWogA0HIAmpBARCfgICAAAtBACECIANBADoA6AEgA0KggICAwAA3ArwCIANBADYCtAIgAyADQZACakEgajYCsAIgAyADQZACajYCuAIgAyAENgKMAyADIANBgAFqNgKIAyADQbACahC1gYCAACEBIANBiANqELaBgIAAIQUgAyADKALAAjYC2AIgAyADKQK4AjcD0AIgAyADKQKwAjcDyAIgAyAENgLgAiADIAEgBSABIAVJGyIENgLoAiADIANBgAFqNgLcAgJAIARFDQADQCADIAJBAWo2AuQCIANBCGogA0HIAmogAhC0gYCAACADKAIIIgRFDQEgAygCDCEBIAMgAygC3AIgAkECdGooAgAiAiACQRB4c0GA/oN4cUEIdiACQQh4czYCsAIgBCABIANBsAJqQQRB0JvAgAAQs4GAgAAgAygC5AIiAiADKALoAkkNAAsLIANB8AFqQSAgA0GQAmpBIEGAnMCAABCzgYCAACADQcgCakEYaiADKQOIAiIGNwMAIANByAJqQRBqIAMpA4ACIgc3AwAgA0HIAmpBCGogAykD+AEiCDcDACADIAMpA/ABIgo3A8gCIAogACkCAIUgCCAAQQhqKQIAhYQgByAAQRBqKQIAhSAGIABBGGopAgCFhIRQIQQLIANBkANqJICAgIAAIAQLpwIBA38jgICAgABBIGsiAySAgICAAAJAAkAgAkEqRw0AIAEoAABBxpq9kgRHDQAgAS0ABEEBRw0AAkAgAS0ABSIEQX9qQf8BcSICQQRJDQAgAEKBgICAEDcCAAwCCwJAIAEoAAYiBSAFQRB4c0GA/oN4cUEIdiAFQQh4cyIFQX9qIAJBAnQoApCcwIAASQ0AIABCgYCAgBA3AgAMAgsgA0IANwMYIANCADcDECADQgA3AwggA0IANwMAIANBICABQQpqQSBBsJvAgAAQs4GAgAAgACAEOgAoIAAgBTYCJCAAQQA2AgAgACADKQMYNwIcIAAgAykDEDcCFCAAIAMpAwg3AgwgACADKQMANwIEDAELIABCgYCAgBA3AgALIANBIGokgICAgAALDgAgACABIAIQjICAgAALDAAgACABEI6AgIAACw4AIAAgASACEIeAgIAACw4AIAAgASACEIqAgIAACw0AIAAgARDCgYCAAA8LDwAgACABIAIQxoGAgAAPCxEAIAAgASACIAMQyIGAgAAPCw0AIAAgARDMgYCAAA8LAwAPCy0BAX8jgICAgABBEGsiAySAgICAACAAIAEgA0EPakGgnMCAACACEPqBgIAAAAv+JAIafwJ+I4CAgIAAQfABayIDJICAgIAAIANBBGpBAEHAAPwLACAAKAIcIQQgACgCGCEFIAAoAhQhBiAAKAIQIQcgACgCDCEIIAAoAgghCSAAKAIEIQogACgCACELAkACQCACRQ0AIAEgAkEGdGohDCADQQRqQcAAaiENA0AgA0KAgICAwAA3AnQgAyABNgJoIANBwAA2AmwgAyABQcAAaiIBNgJwIANBxABqIANBBGogDSADQegAahCggICAAAJAIAMoAmQiDiADKAJgIgJNDQAgAygCXEEERw0DIA4gAmshDyADKAJEIAJBAnQiDmohAiADKAJMIA5qIQ4DQCACIA4oAAAiECAQQRB4c0GA/oN4cUEIdiAQQQh4czYCACACQQRqIQIgDkEEaiEOIA9Bf2oiDw0ACwsgAyADKAIEIg82AswBIAMgAygCCCIRNgLIASADIAMoAgwiEjYCxAEgAyADKAIQIhM2AsABIAMgCjYC1AEgAyAGNgLcASADIAs2AtABIAMgBzYC2AEgAyAJNgJoIAMgCDYCbCADIAU2AnAgAyAENgJ0IAMgAygCICIUNgKQASADIAMoAhwiFTYClAEgAyADKAIYIhY2ApgBIAMgAygCFCIXNgKcASADIAMoAjAiGDYCoAEgAyADKAIsIhk2AqQBIAMgAygCKCIaNgKoASADIAMoAiQiGzYCrAEgAygCQCECIAMoAjwhDiADKAI4IRAgAyADKAI0Ihw2ArwBIAMgEDYCuAEgAyAONgK0ASADIAI2ArABIAMgD0GY36iUBGoiDzYCUCADIBFBkYndiQdqIhE2AkwgAyASQc/3g657aiISNgJIIAMgE0Glt9fNfmoiEzYCRCADQeABaiADQegAaiADQdABaiADQcQAahChgICAACADIAMpAuABNwNoIAMgAykC6AE3A3AgAyASNgLsASADIBM2AugBIAMgDzYC5AEgAyARNgLgASADQcQAaiADQdABaiADQegAaiADQeABahChgICAACADIAMpAkw3A9gBIAMgAykCRDcD0AEgAyAXQduE28oDaiIPNgJQIAMgFkHxo8TPBWoiETYCTCADIBVBpIX+kXlqIhI2AkggAyAUQdW98dh6aiITNgJEIANB4AFqIANB6ABqIANB0AFqIANBxABqEKGAgIAAIAMgAykC4AE3A2ggAyADKQLoATcDcCADIBI2AuwBIAMgEzYC6AEgAyAPNgLkASADIBE2AuABIANBxABqIANB0AFqIANB6ABqIANB4AFqEKGAgIAAIAMgAykCTDcD2AEgAyADKQJENwPQASADIBtBmNWewH1qIg82AlAgAyAaQYG2jZQBaiIRNgJMIAMgGUG+i8ahAmoiEjYCSCADIBhBw/uxqAVqIhM2AkQgA0HgAWogA0HoAGogA0HQAWogA0HEAGoQoYCAgAAgAyADKQLgATcDaCADIAMpAugBNwNwIAMgEjYC7AEgAyATNgLoASADIA82AuQBIAMgETYC4AEgA0HEAGogA0HQAWogA0HoAGogA0HgAWoQoYCAgAAgAyADKQJMNwPYASADIAMpAkQ3A9ABIAMgHEH0uvmVB2oiDzYCUCADIBBB/uP6hnhqIhA2AkwgAyAOQaeN8N55aiIONgJIIAMgAkH04u+MfGoiAjYCRCADQeABaiADQegAaiADQdABaiADQcQAahChgICAACADIAMpAuABNwNoIAMgAykC6AE3A3AgAyAONgLsASADIAI2AugBIAMgDzYC5AEgAyAQNgLgASADQcQAaiADQdABaiADQegAaiADQeABahChgICAACADIAMpAkw3A9gBIAMgAykCRDcD0AEgA0GAAWogA0HAAWogA0GQAWogA0GgAWogA0GwAWoQooCAgAAgAygCgAEhAiADKAKEASEOIAMoAogBIRAgAyADKAKMAUHB0+2kfmoiDzYCUCADIBBBho/5/X5qIhA2AkwgAyAOQca7hv4AaiIONgJIIAMgAkHMw7KgAmoiAjYCRCADQeABaiADQegAaiADQdABaiADQcQAahChgICAACADIAMpAuABNwNoIAMgAykC6AE3A3AgAyAONgLsASADIAI2AugBIAMgDzYC5AEgAyAQNgLgASADQcQAaiADQdABaiADQegAaiADQeABahChgICAACADIAMpAkw3A9gBIAMgAykCRDcD0AEgA0HAAWogA0GQAWogA0GgAWogA0GwAWogA0GAAWoQooCAgAAgAygCwAEhAiADKALEASEOIAMoAsgBIRAgAyADKALMAUHv2KTvAmoiDzYCUCADIBBBqonS0wRqIhA2AkwgAyAOQdzTwuUFaiIONgJIIAMgAkHakea3B2oiAjYCRCADQeABaiADQegAaiADQdABaiADQcQAahChgICAACADIAMpAuABNwNoIAMgAykC6AE3A3AgAyAONgLsASADIAI2AugBIAMgDzYC5AEgAyAQNgLgASADQcQAaiADQdABaiADQegAaiADQeABahChgICAACADIAMpAkw3A9gBIAMgAykCRDcD0AEgA0GQAWogA0GgAWogA0GwAWogA0GAAWogA0HAAWoQooCAgAAgAygCkAEhAiADKAKUASEOIAMoApgBIRAgAyADKAKcAUHSovnBeWoiDzYCUCADIBBB7YzHwXpqIhA2AkwgAyAOQcjPjIB7aiIONgJIIAMgAkHH/+X6e2oiAjYCRCADQeABaiADQegAaiADQdABaiADQcQAahChgICAACADIAMpAuABNwNoIAMgAykC6AE3A3AgAyAONgLsASADIAI2AugBIAMgDzYC5AEgAyAQNgLgASADQcQAaiADQdABaiADQegAaiADQeABahChgICAACADIAMpAkw3A9gBIAMgAykCRDcD0AEgA0GgAWogA0GwAWogA0GAAWogA0HAAWogA0GQAWoQooCAgAAgAygCoAEhAiADKAKkASEOIAMoAqgBIRAgAyADKAKsAUHzl4C3fGoiDzYCUCADIBBBx6KerX1qIhA2AkwgAyAOQdHGqTZqIg42AkggAyACQefSpKEBaiICNgJEIANB4AFqIANB6ABqIANB0AFqIANBxABqEKGAgIAAIAMgAykC4AE3A2ggAyADKQLoATcDcCADIA42AuwBIAMgAjYC6AEgAyAPNgLkASADIBA2AuABIANBxABqIANB0AFqIANB6ABqIANB4AFqEKGAgIAAIAMgAykCTDcD2AEgAyADKQJENwPQASADQbABaiADQYABaiADQcABaiADQZABaiADQaABahCigICAACADKAKwASECIAMoArQBIQ4gAygCuAEhECADIAMoArwBQYWV3L0CaiIPNgJQIAMgEEG4wuzwAmoiEDYCTCADIA5B/Nux6QRqIg42AkggAyACQZOa4JkFaiICNgJEIANB4AFqIANB6ABqIANB0AFqIANBxABqEKGAgIAAIAMgAykC4AE3A2ggAyADKQLoATcDcCADIA42AuwBIAMgAjYC6AEgAyAPNgLkASADIBA2AuABIANBxABqIANB0AFqIANB6ABqIANB4AFqEKGAgIAAIAMgAykCTDcD2AEgAyADKQJENwPQASADQYABaiADQcABaiADQZABaiADQaABaiADQbABahCigICAACADKAKAASECIAMoAoQBIQ4gAygCiAEhECADIAMoAowBQdTmqagGaiIPNgJQIAMgEEG7laizB2oiEDYCTCADIA5BrpKLjnhqIg42AkggAyACQYXZyJN5aiICNgJEIANB4AFqIANB6ABqIANB0AFqIANBxABqEKGAgIAAIAMgAykC4AE3A2ggAyADKQLoATcDcCADIA42AuwBIAMgAjYC6AEgAyAPNgLkASADIBA2AuABIANBxABqIANB0AFqIANB6ABqIANB4AFqEKGAgIAAIAMgAykCTDcD2AEgAyADKQJENwPQASADQcABaiADQZABaiADQaABaiADQbABaiADQYABahCigICAACADKALAASECIAMoAsQBIQ4gAygCyAEhECADIAMoAswBQaHR/5V6aiIPNgJQIAMgEEHLzOnAemoiEDYCTCADIA5B8JauknxqIg42AkggAyACQaOjsbt8aiICNgJEIANB4AFqIANB6ABqIANB0AFqIANBxABqEKGAgIAAIAMgAykC4AE3A2ggAyADKQLoATcDcCADIA42AuwBIAMgAjYC6AEgAyAPNgLkASADIBA2AuABIANBxABqIANB0AFqIANB6ABqIANB4AFqEKGAgIAAIAMgAykCTDcD2AEgAyADKQJENwPQASADQZABaiADQaABaiADQbABaiADQYABaiADQcABahCigICAACADKAKQASECIAMoApQBIQ4gAygCmAEhECADIAMoApwBQZnQy4x9aiIPNgJQIAMgEEGkjOS0fWoiEDYCTCADIA5Bheu4oH9qIg42AkggAyACQfDAqoMBaiICNgJEIANB4AFqIANB6ABqIANB0AFqIANBxABqEKGAgIAAIAMgAykC4AE3A2ggAyADKQLoATcDcCADIA42AuwBIAMgAjYC6AEgAyAPNgLkASADIBA2AuABIANBxABqIANB0AFqIANB6ABqIANB4AFqEKGAgIAAIAMgAykCTDcD2AEgAyADKQJENwPQASADQaABaiADQbABaiADQYABaiADQcABaiADQZABahCigICAACADKAKgASECIAMoAqQBIQ4gAygCqAEhECADIAMoAqwBQZaCk80BaiIPNgJQIAMgEEGI2N3xAWoiEDYCTCADIA5BzO6hugJqIg42AkggAyACQbX5wqUDaiICNgJEIANB4AFqIANB6ABqIANB0AFqIANBxABqEKGAgIAAIAMgAykC4AE3A2ggAyADKQLoATcDcCADIA42AuwBIAMgAjYC6AEgAyAPNgLkASADIBA2AuABIANBxABqIANB0AFqIANB6ABqIANB4AFqEKGAgIAAIAMgAykCTDcD2AEgAyADKQJENwPQASADQbABaiADQYABaiADQcABaiADQZABaiADQaABahCigICAACADKAKwASECIAMoArQBIQ4gAygCuAEhECADIAMoArwBQbOZ8MgDaiIPNgJQIAMgEEHK1OL2BGoiEDYCTCADIA5Bz5Tz3AVqIg42AkggAyACQfPfucEGaiICNgJEIANB4AFqIANB6ABqIANB0AFqIANBxABqEKGAgIAAIAMgAykC4AE3A2ggAyADKQLoATcDcCADIA42AuwBIAMgAjYC6AEgAyAPNgLkASADIBA2AuABIANBxABqIANB0AFqIANB6ABqIANB4AFqEKGAgIAAIAMgAykCTDcD2AEgAyADKQJENwPQASADQYABaiADQcABaiADQZABaiADQaABaiADQbABahCigICAACADKAKAASECIAMoAoQBIQ4gAygCiAEhECADIAMoAowBQe6FvqQHaiIPNgJQIAMgEEHvxpXFB2oiEDYCTCADIA5BlPChpnhqIg42AkggAyACQYiEnOZ4aiICNgJEIANB4AFqIANB6ABqIANB0AFqIANBxABqEKGAgIAAIAMgAykC4AE3A2ggAyADKQLoATcDcCADIA42AuwBIAMgAjYC6AEgAyAPNgLkASADIBA2AuABIANBxABqIANB0AFqIANB6ABqIANB4AFqEKGAgIAAIAMgAykCTDcD2AEgAyADKQJENwPQASADQcABaiADQZABaiADQaABaiADQbABaiADQYABahCigICAACADKALAASECIAMoAsQBIQ4gAygCyAEhECADIAMoAswBQfr/+4V5aiIPNgJQIAMgEEHr2cGiemoiEDYCTCADIA5B98fm93tqIg42AkggAyACQfLxxbN8aiICNgJEIANB4AFqIANB6ABqIANB0AFqIANBxABqEKGAgIAAIAMgAykC4AE3A2ggAyADKQLoATcDcCADIA42AuwBIAMgAjYC6AEgAyAPNgLkASADIBA2AuABIANBxABqIANB0AFqIANB6ABqIANB4AFqEKGAgIAAIAMgAykCTCIdNwPYASADIAMpAkQiHjcD0AEgAygCdCAEaiEEIAMoAnAgBWohBSADKAJsIAhqIQggAygCaCAJaiEJIB2nIAdqIQcgHqcgC2ohCyADKALcASAGaiEGIAMoAtQBIApqIQogASAMRw0ACwsgACAENgIcIAAgBTYCGCAAIAY2AhQgACAHNgIQIAAgCDYCDCAAIAk2AgggACAKNgIEIAAgCzYCACADQfABaiSAgICAAA8LQbCcwIAAQStB3JzAgAAQnoCAgAAAC54BAQN/I4CAgIAAQRBrIgQkgICAgAAgBCACNgIMIAQgATYCCCAEQQhqEOiBgIAAIQUCQCADKAIQIgYNAEHsnMCAABCogoCAAAALIAAgAjYCBCAAIAE2AgAgAEEANgIcIAAgAykCADcCCCAAIAMpAgg3AhAgACADKAIQNgIYIAAgBSADKAIEIAZuIgMgBSADSRs2AiAgBEEQaiSAgICAAAvcAQEHfyAAIAIoAggiBEEadyAEQRV3cyAEQQd3cyADKAIMaiABKAIMaiABKAIIIgUgAigCDCIGcyAEcSAFc2oiByABKAIEaiIINgIMIAAgASgCACIJIAIoAgQiCnMgAigCACICcSAJIApxcyACQR53IAJBE3dzIAJBCndzaiAHaiIBNgIEIAAgCSAFIAMoAghqIAYgCCAGIARzcXNqIAhBGncgCEEVd3MgCEEHd3NqIgRqNgIIIAAgAUEedyABQRN3cyABQQp3cyABIAogAnNxIAogAnFzaiAEajYCAAvtAQEDfyAAIAEoAggiBUEZdyAFQQ53cyAFQQN2cyABKAIMaiADKAIIaiAEKAIEIgZBD3cgBkENd3MgBkEKdnNqIgY2AgwgACAFIAEoAgQiB0EZdyAHQQ53cyAHQQN2c2ogAygCBGogBCgCACIFQQ93IAVBDXdzIAVBCnZzaiIFNgIIIAAgByABKAIAIgFBGXcgAUEOd3MgAUEDdnNqIAMoAgBqIAZBD3cgBkENd3MgBkEKdnNqNgIEIAAgASAEKAIMaiACKAIMIgFBGXcgAUEOd3MgAUEDdnNqIAVBD3cgBUENd3MgBUEKdnNqNgIACxIAIAFB/JzAgABBAhChgoCAAAtGAQF/I4CAgIAAQRBrIgIkgICAgAAgAiAANgIMIAFBkJ3AgABBESACQQxqQYCdwIAAEJ2CgIAAIQAgAkEQaiSAgICAACAACwQAQQALHwACQCAAKAIAQX9GDQAgABCUgYCAACAAEJ6BgIAACwv0AQICfwN+I4CAgIAAQdAAayICJICAgIAAAkACQCABKAIEIgMNAEEAIQEgAEEAOgABDAELIAEgA0F/ajYCBCACQQxqIAEoAgAgAiACEKiAgIAAAkAgAi0ADA0AIAAgAi0ADzoABCAAIAIvAA07AQIgAiACKQIUIgQ3AzAgAiACKQIcIgU3AzggAiACKQIkIgY3A0AgAiACLQAsIgE6AEggACACKAIQNgAFIABBAToAASAAIAQ3AAkgACAFNwARIAAgBjcAGSAAIAE6ACFBACEBDAELIAAgAigCEDYCBEEBIQELIAAgAToAACACQdAAaiSAgICAAAvUAQIBfwN+I4CAgIAAQdAAayIEJICAgIAAIARBDGogAUEgIARBzwBqQYygwIAAENyAgIAAQQEhAQJAAkAgBC0ADEEBRw0AIAAgBCgCEDYCBAwBCyAAIAQtAA86AAMgACAELwANOwABIAQgBCkCFCIFNwMwIAQgBCkCHCIGNwM4IAQgBCkCJCIHNwNAIAQgBC0ALCIBOgBIIAAgBCgCEDYCBCAAIAU3AgggACAGNwIQIAAgBzcCGCAAIAE6ACBBACEBCyAAIAE6AAAgBEHQAGokgICAgAAL7AEBAn8jgICAgABBEGsiAiSAgICAACACQQRqIAEQq4CAgAACQAJAIAItAARBAUcNACACKAIIIQEgAEF9NgIAIAAgATYCBAwBCwJAAkACQCACLQAFIgMOAgECAAsgAkGEgICAeDYCBCACIAM2AgggAkEEahClgYCAACEBIABBfTYCACAAIAE2AgQMAgsgAEF+NgIADAELIAJBBGogARCtgICAACACKAIIIQECQCACKAIEIgNBfkcNACAAQX02AgAgACABNgIEDAELIAAgAigCDDYCCCAAIAE2AgQgACADNgIACyACQRBqJICAgIAAC9IBAQN/I4CAgIAAQRBrIgIkgICAgAAgAkEANgIIAkACQCABKAIEIgNBA0sNACACQoHKADcDCCACQQhqEKmBgIAAIQEgAEH/AToAACAAIAE2AgQMAQsgAkEIakEEIAEoAgAiBEEEQcifwIAAELOBgIAAIAEgA0F8ajYCBCABIARBBGo2AgAgAkEIaiACNQIIENWAgIAAAkAgAi0ACEEBRw0AIAAgAigCDDYCBCAAQf8BOgAADAELIAAgATYCBCAAIAItAAk6AAALIAJBEGokgICAgAALmgEBBH8jgICAgABBEGsiAiSAgICAAEEAIQMgAkEAOgAHAkACQCABKAIEIgQNACACQoHKADcDCCAAIAJBCGoQqYGAgAA2AgRBASEDDAELIAJBB2pBASABKAIAIgVBAUHIn8CAABCzgYCAACABIARBf2o2AgQgASAFQQFqNgIAIAAgAi0ABzoAAQsgACADOgAAIAJBEGokgICAgAALnAcDA38CfgN/I4CAgIAAQaABayICJICAgIAAIAJCADcDaAJAAkAgASgCBCIDQQdLDQAgAkKBygA3A2ggAkHoAGoQqYGAgAAhA0EBIQQMAQsgAkHoAGpBCCABKAIAIgRBCEHIn8CAABCzgYCAACABIANBeGo2AgQgASAEQQhqNgIAIAJBCGogAikDaBCjgYCAACACKAIMIQMgAigCCCEECwJAAkAgBEEBRw0AIABBADYCACAAIAM2AgQMAQsgAiADNgIUIAIgATYCECACQegAakHYn8CAABCHgYCAACACKQNwIQUgAikDaCEGAkACQCADDQBBqJ3AgAAhAUEAIQRBACEHQQAhAwwBCyADQZe6ASADQZe6AUkbIQECQAJAIANBD0kNAEEBQSAgAUEDdEEHbkF/amdrdCEBDAELQQQgAUEIcUEIaiADQQRJGyEBCyACQegAaiACQZ8BakEsQQggAUEBEImBgIAAIAIoAnAhByACKAJsIQMCQCACKAJoIgENAEEAIQEMAQsgAigCdCEEIANBCWoiCEUNACABQf8BIAj8CwALIAIgBTcDMCACIAY3AyggAiAENgIkIAIgBzYCICACIAM2AhwgAiABNgIYIAJB6ABqQQRqIQEgAkHuAGohCQNAIAJB6ABqIAJBEGoQp4CAgAACQAJAIAItAGhBAUcNAEF8IQQgAkE8aiEHIAIoAmwhAwwBC0F9IQQgAkE8aiEHIAItAGlBAXFFDQAgAkGQAWogAigCEBCpgICAACACKAKUASEDAkAgAigCkAEiBEF9Rw0AQXwhBAwBCyACIAQ2AjwgAigCmAEhBCACIAkpAQA3A0AgAiAJKQEINwNIIAIgCSkBEDcDUCACIAkoARg2AlggAkE4aiEHIAMhCCACKAFqIQMLIAcgBDYCAAJAAkACQCACKAI8IgRBBGoOAgACAQsgAEEANgIAIAAgAzYCBCACQRhqIAJBLEEIELiAgIAADAMLIAIoAjghByABIAIpA0A3AgAgASACKQNINwIIIAEgAikDUDcCECABIAIoAlg2AhggAiADNgJoIAIgBzYCZCACIAg2AmAgAiAENgJcIAJBkAFqIAJBGGogAkHoAGogAkHcAGoQhIGAgAAgAigCkAFBf0gNASACQZABahCmgICAAAwBCwsgACACKQMwNwMYIAAgAikDKDcDECAAIAIpAyA3AwggACACKQMYNwMACyACQaABaiSAgICAAAvXAgIEfwF+I4CAgIAAQRBrIgIkgICAgAAgAkIANwMIAkACQCABKAIEIgNBB0sNACACQoHKADcDCCACQQhqEKmBgIAAIQRBASEFDAELIAJBCGpBCCABKAIAIgRBCEHIn8CAABCzgYCAACABIANBeGoiAzYCBCABIARBCGo2AgAgAiACKQMIEKOBgIAAIAIoAgQhBCACKAIAIQULAkACQAJAIAVBAUcNACAAQX42AgAgACAENgIEDAELAkAgAyAETw0AIAJBCGpBJUEBQQAQlYGAgAAgAikDCCEGEJ2AgIAAQQxBBBCZgICAACIBRQ0CIAEgBjcCBCABQYCAgIB4NgIAIAAgATYCBCAAQX42AgAMAQsgACAENgIIIABBfzYCACABIAMgBGs2AgQgACABKAIAIgM2AgQgASADIARqNgIACyACQRBqJICAgIAADwtBBEEMEPCBgIAAAAu2AgEDfyOAgICAAEEgayIDJICAgIAAAkACQCACDQBBAEH4ncCAAEGwncCAABD/gICAACECIABBfjYCACAAIAI2AgQMAQsgA0EUaiABEK2AgIAAIAMoAhghBAJAIAMoAhQiBUF+Rw0AIABBfjYCACAAIAQ2AgQMAQsgAyADKAIcNgIQIAMgBDYCDCADIAU2AggCQAJAIAJBAUcNAEEBQfidwIAAQbCdwIAAEP+AgIAAIQIMAQsgA0EUaiABEK2AgIAAIAMoAhghAiADKAIUIgFBfkYNACADKAIcIQQgACADKAIQNgIMIAAgAykCCDcCBCAAIAQ2AhggACACNgIUIAAgATYCECAAQYKAgIB4NgIADAELIABBfjYCACAAIAI2AgQgA0EIahCmgICAAAsgA0EgaiSAgICAAAuJAwEEfyOAgICAAEHQAGsiAySAgICAACADIAI2AgggAyABNgIEIANBDGogA0EEahCngICAAAJAAkACQCADLQAMQQFHDQAgAygCECECDAELIAMgAykCFDcDMCADIAMpAhw3AzggAyADKQIkNwNAIAMgAy8BLDsBSAJAIAMtAA1BAXFFDQACQCADKAIIDQBBAUH4nsCAAEGwncCAABD/gICAACECIABBfjYCACAAIAI2AgQMAwsgAygCECEBIAMvAQ4hBCADQQxqIAMoAgQQrYCAgAAgAygCECECAkAgAygCDCIFQX5HDQAgAEF+NgIAIAAgAjYCBAwDCyADKAIUIQYgACADLwFIOwEuIAAgAykDQDcBJiAAIAMpAzg3AR4gACADKQMwNwEWIAAgATYBEiAAIAQ7ARAgACAGNgIMIAAgAjYCCCAAIAU2AgQgAEGEgICAeDYCAAwCC0EAQfiewIAAQbCdwIAAEP+AgIAAIQILIABBfjYCACAAIAI2AgQLIANB0ABqJICAgIAAC40EAQV/I4CAgIAAQeAAayIDJICAgIAAIAMgAjYCECADIAE2AgwgA0EUaiADQQxqEKeAgIAAAkACQAJAAkAgAy0AFEEBRw0AIAMoAhghAgwBCyADIAMpAhw3AzggAyADKQIkNwNAIAMgAykCLDcDSCADIAMvATQ7AVACQCADLQAVQQFxRQ0AAkAgAygCECIBDQBBAUHAn8CAAEGwncCAABD/gICAACECIABBfjYCACAAIAI2AgQMBAsgAygCGCEEIAMvARYhBSADQRRqIAMoAgwiBhCtgICAACADKAIYIQIgAygCFCIHQX5HDQIgAEF+NgIAIAAgAjYCBAwDC0EAQcCfwIAAQbCdwIAAEP+AgIAAIQILIABBfjYCACAAIAI2AgQMAQsgAyADKAIcNgJcIAMgAjYCWCADIAc2AlQCQAJAIAFBAUYNACADQRRqIAYQrYCAgAAgAygCGCECIAMoAhQiAUF+Rg0BIAMoAhwhByAAIAMoAlw2AgggACADKQJUNwIAIAAgAykDODcBHiAAIAMpA0A3ASYgACADKQNINwEuIAAgAy8BUDsBNiAAIAQ2ARogACAFOwEYIAAgBzYCFCAAIAI2AhAgACABNgIMDAILQQJBwJ/AgABBsJ3AgAAQ/4CAgAAhAgsgAEF+NgIAIAAgAjYCBCADQdQAahCmgICAAAsgA0HgAGokgICAgAALiQMBBH8jgICAgABB0ABrIgMkgICAgAAgAyACNgIIIAMgATYCBCADQQxqIANBBGoQp4CAgAACQAJAAkAgAy0ADEEBRw0AIAMoAhAhAgwBCyADIAMpAhQ3AzAgAyADKQIcNwM4IAMgAykCJDcDQCADIAMvASw7AUgCQCADLQANQQFxRQ0AAkAgAygCCA0AQQFBuJ7AgABBsJ3AgAAQ/4CAgAAhAiAAQX42AgAgACACNgIEDAMLIAMoAhAhASADLwEOIQQgA0EMaiADKAIEEK2AgIAAIAMoAhAhAgJAIAMoAgwiBUF+Rw0AIABBfjYCACAAIAI2AgQMAwsgAygCFCEGIAAgAy8BSDsBLiAAIAMpA0A3ASYgACADKQM4NwEeIAAgAykDMDcBFiAAIAE2ARIgACAEOwEQIAAgBjYCDCAAIAI2AgggACAFNgIEIABBg4CAgHg2AgAMAgtBAEG4nsCAAEGwncCAABD/gICAACECCyAAQX42AgAgACACNgIECyADQdAAaiSAgICAAAsvAQF/QaDzwIAAIQECQEEALQCw88CAAEEBRg0AQaDzwIAAIAAQiIGAgAAhAQsgAQvvBgYGfwF+An8BfgF/AX4jgICAgABB0ABrIgUkgICAgAAgBSADNgIcIAEoAgwhBiAFIAVBHGo2AiACQAJAAkAgBiACaiIDIAZJDQACQAJAIAMgASgCBCICIAJBAWpBA3ZBB2wgAkEISRsiAkEBdk0NAAJAAkAgAyACQQFqIgIgAyACSxsiA0EPSQ0AIANB/////wFLDQVBAUEgIANBA3RBB25Bf2pna3QhAwwBC0EEIANBCHFBCGogA0EESRshAwsgBUHAAGogAUEQaiICQSxBCCADIAQQiYGAgAAgBSgCSCEHIAUoAkQhCCAFKAJAIgRFDQQgBSgCTCEDAkAgCEEJaiIJRQ0AIARB/wEgCfwLAAsgBSADNgI8IAUgBzYCOCAFIAg2AjQgBSAENgIwIAVCrICAgIABNwIoIAUgAjYCJCAFQTBqIQoCQAJAIAYNAEEAIQMMAQsgASgCACICKQMAQn+FQoCBgoSIkKDAgH+DIQtBACEDA0ACQCALQgBSDQADQCADQQhqIQMgAkEIaiICKQMAQoCBgoSIkKDAgH+DIgtCgIGChIiQoMCAf1ENAAsgC0KAgYKEiJCgwIB/hSELCwJAIAQgCCAFKAIcIAEoAgBBACALeqdBA3YgA2oiDGtBLGxqQVRqENaAgIAApyINcSIJaikAAEKAgYKEiJCgwIB/gyIOQgBSDQBBCCEPA0AgCSAPaiEJIA9BCGohDyAEIAkgCHEiCWopAABCgIGChIiQoMCAf4MiDlANAAsLIAtCf3whEAJAIAQgDnqnQQN2IAlqIAhxIglqLAAAQQBIDQAgBCkDAEKAgYKEiJCgwIB/g3qnQQN2IQkLIBAgC4MhCyAEIAlqIA1BGXYiDToAACAEIAlBeGogCHFqQQhqIA06AAAgBCAJQX9zQSxsaiABKAIAIAxBf3NBLGxqQSz8CgAAIAZBf2oiBg0ACyABKAIMIQMLIAUgAzYCPCAFIAcgA2s2AjggASAKQQQQjYGAgAAgBUEkahC0gICAAAwBCyABIAVBIGpB3J/AgABBLBC1gICAAAtBfyEIDAILIAVBCGogBBDmgYCAACAFKAIMIQcgBSgCCCEIDAELIAVBEGogBBDmgYCAACAFKAIUIQcgBSgCECEICyAAIAc2AgQgACAINgIAIAVB0ABqJICAgIAAC0wBA38CQCAAKAIQIgFFDQAgASAAKAIIIgIgACgCBCABQQFqbGpBf2pBACACa3EiA2pBCWoiAUUNACAAKAIMIANrIAEgAhCagICAAAsLkAUDBX8BfgR/QQAhBAJAIAAoAgQiBUEBaiIGRQ0AIAZBA3YgBkEHcUEAR2ohByAAKAIAIgghBANAIAQgBCkDACIJQn+FQgeIQoGChIiQoMCAAYMgCUL//v379+/fv/8AhHw3AwAgBEEIaiEEIAdBf2oiBw0ACwJAAkAgBkEISQ0AIAggBmogCCkAADcAAAwBCyAGRQ0AIAhBCGogCCAG/AoAAAsgAigCFCEKQQAhBwNAAkAgACgCACIGIAciBGotAABBgAFHDQAgBiADIARBf3NsaiELA0AgASAAIAQgChGAgICAAICAgIAAIQkgACgCBCIHIAmnIgxxIgYhCAJAIAAoAgAiAiAGaikAAEKAgYKEiJCgwIB/gyIJQgBSDQBBCCENIAYhCANAIAggDWohCCANQQhqIQ0gAiAIIAdxIghqKQAAQoCBgoSIkKDAgH+DIglQDQALCwJAIAIgCXqnQQN2IAhqIAdxIghqLAAAQQBIDQAgAikDAEKAgYKEiJCgwIB/g3qnQQN2IQgLAkAgCCAGayAEIAZrcyAHcUEISQ0AIAIgCGoiBi0AACENIAYgDEEZdiIMOgAAIAAoAgAgCEF4aiAHcWpBCGogDDoAACACIAMgCEF/c2xqIQcCQCANQf8BRw0AIAAoAgQhBiAAKAIAIARqQf8BOgAAIAAoAgAgBiAEQXhqcWpBCGpB/wE6AAAgA0UNAyAHIAsgA/wKAAAMAwsgCyAHIAMQvICAgAAMAQsLIAIgBGogDEEZdiIGOgAAIAAoAgAgByAEQXhqcWpBCGogBjoAAAsgBEEBaiEHIAQgBUcNAAsgACgCBCIEIARBAWpBA3ZBB2wgBEEISRshBAsgACAEIAAoAgxrNgIIC8oBBAJ/AX4BfwF+AkAgACgCDCIBRQ0AIAAoAgAiAEEIaiECIAApAwBCf4VCgIGChIiQoMCAf4MhAwNAAkAgA0IAUg0AA0AgAiIEQQhqIQIgAEGgfWohACAEKQMAQoCBgoSIkKDAgH+DIgNCgIGChIiQoMCAf1ENAAsgA0KAgYKEiJCgwIB/hSEDCyADQn98IQUCQCAAQQAgA3qnQQN2a0EsbGpBdGoiBCgCAEF+Rg0AIAQQt4CAgAALIAUgA4MhAyABQX9qIgENAAsLCx8AAkAgACgCAEF/Rg0AIAAQlIGAgAAgABCegYCAAAsLTAEBfwJAIAAoAgQiBEUNACAAELaAgIAAIAQgAyAEQQFqIAJsakF/akEAIANrcSICakEJaiIERQ0AIAAoAgAgAmsgBCADEJqAgIAACwuhAQIBfgN/AkACQCAAKQMAIgFQDQAgACgCECECDAELIAAoAhAhAiAAKAIIIQMDQCACQaB9aiECIAMpAwAhASADQQhqIgQhAyABQoCBgoSIkKDAgH+DIgFCgIGChIiQoMCAf1ENAAsgACACNgIQIAAgBDYCCCABQoCBgoSIkKDAgH+FIQELIAAgAUJ/fCABgzcDACACQQAgAXqnQQN2a0EsbGoLIQAgACgCACgCACABKAIAQQAgAmtBLGxqQVRqENaAgIAACyEAIAAoAgAoAgAgASgCAEEAIAJrQSxsakFUahDWgICAAAuMAQECfyAAIAEgAkECdhCNgYCAAAJAIAJBA3EiA0UNACABIAJBLHEiBGohASAAIARqIQACQAJAIANBAUcNAEEAIQIMAQsgAC8AACEDIAAgAS8AADsAACABIAM7AAAgAkEBcUUNAUECIQILIAAgAmoiAC0AACEDIAAgASACaiICLQAAOgAAIAIgAzoAAAsLSQECfwJAIAAoAhhFDQADQCAAELmAgIAAIQEgACAAKAIYQX9qIgI2AhgCQCABQXRqIgEoAgBBfkYNACABELeAgIAACyACDQALCwsyAQJ/IAAQvYCAgAACQCAAKAIgIgFFDQAgACgCJCICRQ0AIAAoAiggAiABEJqAgIAACwsQACAAIABBLEEIELiAgIAAC1YBAn8jgICAgABBEGsiAiSAgICAACAAKAIEIQMgAiAAKAIIIgCtNwMIIAEoAgAiASACQQhqQQgQkYGAgAAgASADIAAQkYGAgAAgAkEQaiSAgICAAEEAC6sBAQN/I4CAgIAAQRBrIgIkgICAgAAgASgCBCEDIAIgAEEBIAEoAggiBBDDgICAACACKAIEIQECQCACKAIAQQFxDQACQCAERQ0AIAMgBEEFdGohBCABKAIAIQADQEEAIQEDQCACIAMgAWotAAA6AA8gACACQQ9qQQEQkYGAgAAgAUEBaiIBQSBHDQALIANBIGoiAyAERw0ACwtBACEBCyACQRBqJICAgIAAIAELbAEBfyOAgICAAEEQayIHJICAgIAAIAcgAzYCBCAAKAIAIgMgB0EEakEEEJGBgIAAIAYoAgQhACAHIAYoAggiBq03AwggAyAHQQhqQQgQkYGAgAAgAyAAIAYQkYGAgAAgB0EQaiSAgICAAEEAC3EBAn8jgICAgABBEGsiBCSAgICAAEEBIQUCQAJAIAJBAXENACAEQYeAgIB4NgIAIAQQpYGAgAAhAQwBCyAEIAOtNwMAIAEoAgAgBEEIEJGBgIAAQQAhBQsgACABNgIEIAAgBTYCACAEQRBqJICAgIAAC5EBAQN/I4CAgIAAQRBrIgIkgICAgAAgASgCBCEDIAJBCGogAEEBIAEoAggiARDDgICAACACKAIMIQQCQAJAIAIoAghBAXFFDQAgBCEADAELAkAgAUUNACABQSFsIQEDQCADIAQQ0ICAgAAiAA0CIANBIWohAyABQV9qIgENAAsLQQAhAAsgAkEQaiSAgICAACAACzUBAX4gACkDAEIIfCECAkAgASgCCCIBRQ0AIAIgAUEFdEFgaq18QiB8IQILIAAgAjcDAEEAC7YCAQJ/I4CAgIAAQRBrIgIkgICAgAACQAJAAkACQAJAAkACQCAAKAIADgYAAQIDBAUACyABQfSfwIAAQQ1BAEGBoMCAAEEFIABBBGoQwoCAgAAhAAwFCyACQQE2AgggASgCACACQQhqQQQQkYGAgABBACEADAQLIAJBAjYCCCABKAIAIgEgAkEIakEEEJGBgIAAIAAoAgghAyACIAAoAgwiAK03AwggASACQQhqQQgQkYGAgAAgASADIAAQkYGAgABBACEADAMLIAJBAzYCCCABKAIAIAJBCGpBBBCRgYCAAEEAIQAMAgsgAkEENgIIIAEoAgAgAkEIakEEEJGBgIAAQQAhAAwBCyABQfSfwIAAQQ1BBUGGoMCAAEEFIABBBGoQwoCAgAAhAAsgAkEQaiSAgICAACAAC4gBAQF+AkACQAJAAkACQAJAAkAgACgCAA4GAAECAwQFAAsgASkDACAANQIMfEIMfCECDAULIAEpAwBCBHwhAgwECyABKQMAIAA1Agx8Qgx8IQIMAwsgASkDAEIEfCECDAILIAEpAwBCBHwhAgwBCyABKQMAIAA1Agx8Qgx8IQILIAEgAjcDAEEAC8YBAQZ/AkACQCABKAIEIgQNAEEAIQUMAQtBACEFAkACQCABKAIAIgYoAhgoAgAiByAGKAIQIggoAgAiCU0NAEEAIAcgCWsiBSAFIAdLGyEHDAELQQApA7DvwIAAIAatEICAgIAAIgdFDQEgBigCECIIKAIAIQkLAkAgAyAHIAMgB0kbIgUgBCAFIARJGyIFRQ0AIAIgBigCACAJaiAF/AoAAAsgASAEIAVrNgIEIAggBSAJajYCAAsgAEH/AToAACAAIAU2AgQL8gEBBX8jgICAgABBEGsiASSAgICAACABQQRqIABBAEEBQQEQqoGAgAACQAJAAkACQCABKAIEQQFGDQAgASgCDCECEJ2AgIAAQQRBBBCZgICAACIDRQ0BIANBADYCABCdgICAAEEEQQQQmYCAgAAiBEUNAiAEQQA2AgAQnYCAgABBIEEIEJmAgIAAIgVFDQMgBSAANgIIIAUgBK03AxggBSADrTcDECAFIAKtNwMAIAFBEGokgICAgAAgBa0PCyABKAIIIAEoAgwQ7IGAgAAAC0EEQQQQ8IGAgAAAC0EEQQQQ8IGAgAAAC0EIQSAQ8IGAgAAAC1UBAX8jgICAgABBEGsiAiSAgICAACACQYiAgIAANgIMIAJBnKDAgAA2AgggASgCACABKAIEQdaDwIAAIAJBCGoQiIKAgAAhASACQRBqJICAgIAAIAELuAcDAn8CfgZ/I4CAgIAAQcABayICJICAgIAAIAEoAgwhAyACQTBqQdigwIAAEIeBgIAAIAIpAzghBCACKQMwIQVBACEGAkACQCADDQBBoKDAgAAhB0EAIQhBACEJQQAhCgwBCwJAAkACQCADQQ9JDQAgA0H/////AUsNAkEBQSAgA0EDdEEHbkF/amdrdCEHDAELQQQgA0EIcUEIaiADQQRJGyEHCyACQTBqIAJBvwFqQSxBCCAHQQEQiYGAgAAgAigCOCEJIAIoAjQhCgJAIAIoAjAiBw0AQQAhBwwCCyACKAI8IQggCkEJaiILRQ0BIAdB/wEgC/wLAAwBCyACQQhqQQEQ5oGAgABBACEHIAIoAgwhCSACKAIIIQoLIAIgBDcDKCACIAU3AyAgAiAINgIcIAIgCTYCGCACIAo2AhQgAiAHNgIQIAEoAgAiBykDACEEAkACQCABKAIEIgoNAAwBCyAHIApBLGxBeHEiAWtBUGohCCABIApqQTlqIQFBCCEGCyACIAg2AlggAiABNgJUIAIgBjYCUCACIAM2AkggAiAHNgJAIAIgB0EIaiIBNgI4IAIgBEJ/hUKAgYKEiJCgwIB/gyIENwMwIAIgByAKakEBajYCPAJAAkAgA0UNAANAAkAgBEIAUg0AA0AgASIKQQhqIQEgB0GgfWohByAKKQMAQoCBgoSIkKDAgH+DIgRCgIGChIiQoMCAf1ENAAsgAiAHNgJAIAIgATYCOCAEQoCBgoSIkKDAgH+FIQQLIAIgBEJ/fCAEgyIFNwMwIAIgB0EAIAR6p0EDdmtBLGxqIgZBVGoiCikCGDcDeCACIAopAhA3A3AgAiAKKQIINwNoIAIgCikCADcDYCADQX9qIQMgBkF0aigCACIKQX1GDQIgBkF8aigCACEIIAZBeGooAgAhBiACIAIpA3g3A5gBIAIgAikDcDcDkAEgAiACKQNoNwOIASACIAIpA2A3A4ABAkACQCAKQX5GDQACQCAKQX9GDQAgAiAINgK4ASACIAY2ArQBIAIgCjYCsAEMAgsgAkGwAWogBiAIEIOBgIAADAELIAJBfjYCsAELIAJBpAFqIAJBEGogAkGAAWogAkGwAWoQhIGAgAACQCACKAKkAUF/SA0AIAJBpAFqEMyAgIAACyAFIQQgAw0ACwtBACEDCyACIAM2AkggAkEwahC+gICAACAAIAIpAyg3AxggACACKQMgNwMQIAAgAikDGDcDCCAAIAIpAxA3AwAgAkHAAWokgICAgAALHwACQCAAKAIAQX9GDQAgABCUgYCAACAAEJ6BgIAACwuGAQECfyOAgICAAEEQayICJICAgIAAAkACQAJAIAAoAgxBfkcNACACQQA6AA8gASgCACACQQ9qQQEQkYGAgAAMAQsgAkEBOgAOIAEoAgAgAkEOakEBEJGBgIAAIABBDGogARDAgICAACIDDQELIAEgABDEgICAACEDCyACQRBqJICAgIAAIAMLbAEBfgJAAkAgACgCDEF+Rg0AIAEpAwAgACgCFEEIaq18QgF8IQIMAQsgASkDAEIBfCECCwJAAkAgACgCCCIADQAgAkIIfCECDAELIAIgAEEhbEFfakEhbq1CJH58Qix8IQILIAEgAjcDAEEAC2oBAn8jgICAgABBIGsiAiSAgICAACACIAEQrICAgAAgAigCBCEBAkAgAigCACIDRQ0AIAAgAikDGDcDGCAAIAIpAxA3AxAgACACKQMINwMICyAAIAM2AgAgACABNgIEIAJBIGokgICAgAALZAEDfyOAgICAAEEQayICJICAgIAAIAEoAgAhA0EBIQQDQCACIAAgBGotAAA6AA8gAyACQQ9qQQEQkYGAgAAgBEEBaiIEQSFHDQALIAAgARDRgICAACEEIAJBEGokgICAgAAgBAtmAQF/I4CAgIAAQRBrIgIkgICAgAACQAJAIAAtAABBAUcNACACQQE2AgggASgCACACQQhqQQQQkYGAgAAMAQsgAkEANgIMIAEoAgAgAkEMakEEEJGBgIAACyACQRBqJICAgIAAQQALrQEBA38jgICAgABBEGsiAiSAgICAAEEAIQMCQAJAAkACQCAAKAIAIgRBgICAgHhzQQIgBEEASBsOAwABAgALQQAhAyACQQA2AgQgASgCACACQQRqQQQQkYGAgAAMAgsgAkEBNgIIIAEoAgAgAkEIakEEEJGBgIAADAELIAJBAjYCDCABKAIAIAJBDGpBBBCRgYCAACABIAAQwYCAgAAhAwsgAkEQaiSAgICAACADCwwAIAAgARDUgICAAAvIAgEDfyOAgICAAEEgayICJICAgIAAIAJBDGogARCqgICAACACKAIQIQECQAJAAkACQAJAAkACQAJAIAItAAwOBgECAwQFBgALIABBfjYCACAAIAE2AgQMBgsgAkEUaiABEK2AgIAAQX4hAyACKAIYIQECQCACKAIUIgRBfkYNACAAIAIoAhw2AgwgACABNgIIQYCAgIB4IQMgBCEBCyAAIAM2AgAgACABNgIEDAULIAJBFGogARCtgICAAEF+IQMgAigCGCEBAkAgAigCFCIEQX5GDQAgACACKAIcNgIMIAAgATYCCEGBgICAeCEDIAQhAQsgACADNgIAIAAgATYCBAwECyAAIAFBAhCugICAAAwDCyAAIAFBAhCxgICAAAwCCyAAIAFBAhCvgICAAAwBCyAAIAFBAxCwgICAAAsgAkEgaiSAgICAAAv7AQECfyOAgICAAEEwayICJICAgIAAAkACQAJAAkACQAJAAkACQAJAIAFCBVYNACABpw4GAQIDBAUGAQtBASEDIAJBAToACCACIAE3AxAgAkGooMCAADYCHCACQdCgwIAANgIYIAJBioCAgAA2AiwgAkGLgICAADYCJCACIAJBGGo2AiggAiACQQhqNgIgIABBsoTAgAAgAkEgahDygICAADYCBAwHC0EAIQMgAEEAOgABDAYLIABBAToAAQwECyAAQQI6AAEMAwsgAEEDOgABDAILIABBBDoAAQwBCyAAQQU6AAELQQAhAwsgACADOgAAIAJBMGokgICAgAAL2gMCAX8GfiOAgICAAEHQAGsiAiSAgICAACACQgA3AzggAkIANwNAIAIgACkDCCIDNwMwIAIgACkDACIENwMoIAIgA0LzytHLp4zZsvQAhTcDICACIANC7d6R85bM3LfkAIU3AxggAiAEQuHklfPW7Nm87ACFNwMQIAIgBEL1ys2D16zbt/MAhTcDCCACQSA2AkwgAkEIaiACQcwAakEEEN+AgIAAIAJBCGogAUEgEN+AgIAAIAIpAwghBCACKQMYIQMgAjUCQCEFIAIpAzghBiACKQMgIQcgAikDECEIIAJB0ABqJICAgIAAIAcgBiAFQjiGhCIFhSIGQhCJIAYgCHwiBoUiB0IViSAHIAMgBHwiBEIgiXwiB4UiCEIQiSAIIAYgA0INiSAEhSIDfCIEQiCJQv8BhXwiBoUiCEIViSAIIAcgBYUgBCADQhGJhSIDfCIEQiCJfCIFhSIHQhCJIAcgBCADQg2JhSIDIAZ8IgRCIIl8IgaFIgdCFYkgByAEIANCEYmFIgMgBXwiBEIgiXwiBYUiB0IQiSAHIANCDYkgBIUiAyAGfCIEQiCJfCIGhUIViSADQhGJIASFIgNCDYkgAyAFfIUiA0IRiYUgAyAGfCIDQiCJhSADhQsoACAAQQA2AgggAEKAgICAEDcCACAAIAEoAgg2AhQgACABKQIANwIMC50HAQN/I4CAgIAAQSBrIgIkgICAgAACQAJAAkACQAJAAkACQCABKAIAIgNBgICAgHhzDgUAAQIDBAULAkACQCABKAIEQX9GDQAgAiABQQRqIgEoAgg2AhggAiABKQIANwMQDAELIAJBEGogASgCCCABKAIMEIOBgIAACyAAIAIoAhg2AgwgACACKQMQNwIEIABBgICAgHg2AgAMBQsCQAJAIAEoAgRBf0YNACACIAFBBGoiASgCCDYCGCACIAEpAgA3AxAMAQsgAkEQaiABKAIIIAEoAgwQg4GAgAALIAAgAigCGDYCDCAAIAIpAxA3AgQgAEGBgICAeDYCAAwECyABQQRqIQMCQAJAIAEoAhBBf0YNACACIAFBEGoiBCgCCDYCCCACIAQpAgA3AwAMAQsgAiABKAIUIAEoAhgQg4GAgAALAkACQCADKAIAQX9GDQAgAiADKAIINgIYIAIgAykCADcDEAwBCyACQRBqIAEoAgggASgCDBCDgYCAAAsgACACKAIYNgIMIAAgAikDEDcCBCAAIAIoAgg2AhggACACKQMANwIQIABBgoCAgHg2AgAMAwsgACABKQIoNwIoIAAgASkCIDcCICAAIAEpAhg3AhggACABKQIQNwIQAkACQCABKAIEQX9GDQAgAiABQQRqIgEoAgg2AhggAiABKQIANwMQDAELIAJBEGogASgCCCABKAIMEIOBgIAACyAAIAIoAhg2AgwgACACKQMQNwIEIABBg4CAgHg2AgAMAgsgACABKQIoNwIoIAAgASkCIDcCICAAIAEpAhg3AhggACABKQIQNwIQAkACQCABKAIEQX9GDQAgAiABQQRqIgEoAgg2AhggAiABKQIANwMQDAELIAJBEGogASgCCCABKAIMEIOBgIAACyAAIAIoAhg2AgwgACACKQMQNwIEIABBhICAgHg2AgAMAQsgACABKQIwNwIwIAAgASkCKDcCKCAAIAEpAiA3AiAgACABKQIYNwIYIAFBDGohBAJAAkAgA0F/Rg0AIAIgASgCCDYCGCACIAEpAgA3AxAMAQsgAkEQaiABKAIEIAEoAggQg4GAgAALIAAgAigCGDYCCCAAIAIpAxA3AgACQAJAIAQoAgBBf0YNACACIAQoAgg2AhggAiAEKQIANwMQDAELIAJBEGogASgCECABKAIUEIOBgIAACyAAIAIoAhg2AhQgACACKQMQNwIMCyACQSBqJICAgIAACy8BAX9BoPPAgAAhAQJAQQAtALDzwIAAQQFGDQBBoPPAgAAgABCIgYCAACEBCyABCx8AAkAgACgCAEF/Rg0AIAAQlIGAgAAgABCegYCAAAsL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gICAAEHQAGsiAiSAgICAACABpyIDKAIAKAAAIQQgAygCEEEENgIAIAIgBDYCCCACIAM2AgQgAkE4aiAEQQBBAUEBEKqBgIAAIAIoAjwhAwJAIAIoAjhBAUYNACACQQA2AhQgAiACKAJANgIQIAIgAzYCDCACQRhqIAJBBGogAkEMakEAIAIQgYGAgAACQAJAIAItABhB/wFGDQAgAiACKQMYNwMwIAJBjYCAgAA2AkwgAiACQTBqNgJIIAJBOGpBBGpBm4bAgAAgAkHIAGoQ84GAgAAgAkEFNgI4IAJBIGogAkE4ahD2gICAAAJAIAItADBBA0cNACACQTBqQQRyEMiCgIAACyAAIAIpAyg3AxAgACACKQMgNwMIIABBATYCACACQQxqEJSBgIAAIAJBDGoQnoGAgAAMAQsgACACKAIUNgIMIAAgAikCDDcCBCAAQQA2AgALIAJB0ABqJICAgIAADwsgAyACKAJAEOyBgIAAAAupAQECfyOAgICAAEEQayICJICAgIAAIAJBBGogARDvgICAACACKAIIIQMCQCACKAIEQX9GDQAgACACKAIMNgIMIABBADYCCCAAIAOtNwMAAkACQCABKAIAQX9HDQAgASgCBEGCgICAeEgNASABQQRqQQFBIBCOgYCAAAwBCyABEOWAgIAACyACQRBqJICAgIAADwtB/KDAgABBKyADQYyjwIAAEOaAgIAAAAsPACAAKAIAIAEQsoKAgAALDgAgAEEEQTgQjoGAgAALhwEBAn8jgICAgABBEGsiAiSAgICAACACQQRqIAEQ8YCAgAAgAigCCCEDAkAgAigCBEF/Rg0AIAAgAigCDDYCDCAAQQE2AgggACADrTcDAAJAIAEoAgBBf0YNACABEOWAgIAACyACQRBqJICAgIAADwtB/KDAgABBKyADQZyjwIAAEOaAgIAAAAuzAQECfyOAgICAAEEQayICJICAgIAAIAJBBGogARDwgICAACACKAIIIQMCQCACKAIEQX9GDQAgACACKAIMNgIMIABBAjYCCCAAIAOtNwMAAkACQCABKAIAQX9GDQACQCABKAIMQX5GDQAgAUEMahDkgICAAAsgAUEBQSEQjoGAgAAMAQsgAUEEahDlgICAAAsgAkEQaiSAgICAAA8LQfygwIAAQSsgA0Gso8CAABDmgICAAAALlwEBAn8jgICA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AwsgAkEgaiAAEKSBgIAAIAIgAikDIDcCSCACQaGAgIAANgI8IAIgAkHIAGo2AjggASgCACABKAIEQbmGwIAAIAJBOGoQiIKAgAAhAAwCCyACQShqIAAQpIGAgAAgAiACKQMoNwJIIAJBoYCAgAA2AjwgAiACQcgAajYCOCABKAIAIAEoAgRBuYbAgAAgAkE4ahCIgoCAACEADAELIAAoAgQgACgCCCABEMqCgIAAIQALIAJB0ABqJICAgIAAIAALDwAgACgCACABEL6CgIAACw8AIAAoAgAgARDGgoCAAAtEAQF/I4CAgIAAQRBrIgEkgICAgAAgAUGAgICAeDYCBCABIAApAgA3AgggAUEEahClgYCAACEAIAFBEGokgICAgAAgAAuxAQEBfgJAAkACQAJAIAStIAGtfiIFQiCIpw0AIAWnIgRBgICAgHggA2tLDQAgBA0BIAAgAzYCCEEAIQMgAEEANgIEDAMLIABBADYCBAwBCxCdgICAAAJAAkAgAg0AIAQgAxCZgICAACECDAELIAQgAxCcgICAACECCwJAIAINACAAIAQ2AgggACADNgIEDAELIAAgAjYCCCAAIAE2AgRBACEDDAELQQEhAwsgACADNgIAC8cFAQF/I4CAgIAAQRBrIgIkgICAgAACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQCAALQAADhIAAQIDBAUGBwgJCgsMDQ4PEBEACyACIAAtAAE6AAAgAkGjgICAADYCDCACIAI2AgggASgCACABKAIEQZqYwIAAIAJBCGoQiIKAgAAhAAwRCyACIAApAwg3AwAgAkGegICAADYCDCACIAI2AgggASgCACABKAIEQYyYwIAAIAJBCGoQiIKAgAAhAAwQCyACIAApAwg3AwAgAkGkgICAADYCDCACIAI2AgggASgCACABKAIEQYyYwIAAIAJBCGoQiIKAgAAhAAwPCyACIAArAwg5AwAgAkGlgICAADYCDCACIAI2AgggASgCACABKAIEQeeXwIAAIAJBCGoQiIKAgAAhAAwOCyACIAAoAgQ2AgAgAkGmgICAADYCDCACIAI2AgggASgCACABKAIEQfyXwIAAIAJBCGoQiIKAgAAhAAwNCyACIAApAgQ3AgAgAkGngICAADYCDCACIAI2AgggASgCACABKAIEQcyDwIAAIAJBCGoQiIKAgAAhAAwMCyABQY2pwIAAQQoQooKAgAAhAAwLCyABQZepwIAAQQoQooKAgAAhAAwKCyABQaGpwIAAQQwQooKAgAAhAAwJCyABQa2pwIAAQQ4QooKAgAAhAAwICyABQbupwIAAQQgQooKAgAAhAAwHCyABQcOpwIAAQQMQooKAgAAhAAwGCyABQcapwIAAQQQQooKAgAAhAAwFCyABQcqpwIAAQQwQooKAgAAhAAwECyABQdapwIAAQQ8QooKAgAAhAAwDCyABQeWpwIAAQQ0QooKAgAAhAAwCCyABQfKpwIAAQQ4QooKAgAAhAAwBCyABIAAoAgQgACgCCBCigoCAACEACyACQRBqJICAgIAAIAAL0QEBAX8jgICAgABBEGsiAiSAgICAAAJAAkAgACkDAEIBhkKAgICAgICAcFQNACACQaiAgIAANgIMIAIgADYCCCABKAIAIAEoAgRBuYbAgAAgAkEIahCIgoCAACEADAELIAJBADoABCACIAE2AgAgAkGogICAADYCDCACIAA2AggCQCACQYSqwIAAQbmGwIAAIAJBCGoQiIKAgAANAAJAIAItAAQNACABQYCqwIAAQQIQooKAgAANAQtBACEADAELQQEhAAsgAkEQaiSAgICAACAACx8AIAAgAC0ABCABQS5GcjoABCAAKAIAIAEQx4KAgAALnwEBAn8jgICAgABBEGsiAySAgICAAAJAAkACQAJAIAJBB0sNACACRQ0CQQAhBANAIAEgBGotAABBLkYNAiACIARBAWoiBEcNAAwDCwsgA0EIakEuIAEgAhCtgoCAACADKAIIQQFHDQELQQEhBAwBC0EAIQQLIAAgAC0ABCAEcjoABCAAKAIAIAEgAhCigoCAACEEIANBEGokgICAgAAgBAsUACABIAAoAgAgACgCBBCigoCAAAsWACAAIAIgASgCDBGDgICAAICAgIAACxQAIABBhKrAgAAgASACEIiCgIAAC0oBAX8gACgCACEAAkAgASgCCCICQYCAgBBxDQACQCACQYCAgCBxDQAgACABEKOCgIAADwsgACABEMKCgIAADwsgACABEKyCgIAACywAAkAgASADRw0AAkAgAUUNACAAIAIgAfwKAAALDwsgASADIAQQsYKAgAAACyABAX8gACABKAIQIgM2AgQgACABKAIIIAMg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AEEAQZDywIAANgKY8sCAAEEAQaDywIAANgKs8sCAAEEAQZjywIAANgKg8sCAAEEAQajywIAANgK08sCAAEEAQaDywIAANgKo8sCAAEEAQbDywIAANgK88sCAAEEAQajywIAANgKw8sCAAEEAQbjywIAANgLE8sCAAEEAQbDywIAANgK48sCAAEEAQcDywIAANgLM8sCAAEEAQbjywIAANgLA8sCAAEEAIAZBD2pBeHEiAEF4aiICNgLk8sCAAEEAQcDywIAANgLI8sCAAEEAIAYgAGsgCUFYaiIAakEIaiIINgLc8sCAACACIAhBAXI2AgQgBiAAakEoNgIEQQBBgICAATYC8PLAgAALQQAhAkEAKALc8sCAACIAIANNDQBBACAAIANrIgI2AtzywIAAQQBBACgC5PLAgAAiACADaiIINgLk8sCAACAIIAJBAXI2AgQgACADQQNyNgIEIABBCGohAgsgAUEQaiSAgICAACACCwMAAAtwAQJ/AkACQCAAQXxqKAIAIgNBeHEiBEEEQQggA0EDcSIDGyABakkNAAJAIANFDQAgBCABQSdqSw0CCyAAEMeBgIAADwtBnKvAgABBLkHMq8CAABD9gYCAAAALQdyrwIAAQS5BjKzAgAAQ/YGAgAAAC54HAQV/IABBeGoiASAAQXxqKAIAIgJBeHEiAGohAwJAAkAgAkEBcQ0AIAJBAnFFDQEgASgCACICIABqIQACQCABIAJrIgFBACgC4PLAgABHDQAgAygCBEEDcUEDRw0BQQAgADYC2PLAgAAgAyADKAIEQX5xNgIEIAEgAEEBcjYCBCADIAA2AgAPCyABIAIQyYGAgAALAkACQAJAAkACQAJAAkACQCADKAIEIgJBAnENACADQQAoAuTywIAARg0CIANBACgC4PLAgABGDQUgAyACQXhxIgIQyYGAgAAgASACIABqIgBBAXI2AgQgASAAaiAANgIAIAFBACgC4PLAgABHDQFBACAANgLY8sCAAA8LIAMgAkF+cTYCBCABIABBAXI2AgQgASAAaiAANgIACyAAQYACSQ0BIAEgABDPgYCAAEEAIQFBAEEAKAL48sCAAEF/aiIANgL48sCAACAARQ0CDAYLQQAgATYC5PLAgABBAEEAKALc8sCAACAAaiIANgLc8sCAACABIABBAXI2AgQCQCABQQAoAuDywIAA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gIAITw0AIAFBJiADZyICa3ZBAXEgAkEBdHJBPnMhAgsgAEIANwIQIAAgAjYCHCACQQJ0QbjvwIAAaiEDAkBBACgC1PLAgABBASACdCIEcQ0AIAMgADYCACAAIAM2AhggACAANgIMIAAgADYCCEEAQQAoAtTywIAAIARyNgLU8sCAAA8LAkACQAJAIAEgAygCACIEKAIEQXhxRw0AIAQhAgwBCyABQQBBGSACQQF2ayACQR9GG3QhAwNAIAQgA0EddkEEcWoiBSgCECICRQ0CIANBAXQhAyACIQQgASACKAIEQXhxRw0ACwsgAigCCCIDIAA2AgwgAiAANgIIIABBADYCGCAAIAI2AgwgACADNgIIDwsgBUEQaiAANgIAIAAgBDYCGCAAIAA2AgwgACAANgIIC14BAn9BACEBQQBBACgCjPPAgAAiAkEBajYCjPPAgAACQCACQQBIDQBBASEBQQAtAJjzwIAADQBBACAAOgCY88CAAEEAQQAoApTzwIAAQQFqNgKU88CAAEECIQELIAELPAEBfyOAgICAAEEQayIBJICAgIAAIAFBrYCAgACtQiCGIAFBD2qthDcDAEHQhcCAACABIAAQiYKAgAAAC0QBAX8jgICAgABBEGsiAiSAgICAACACQQhqIAFB6KzAgABBCxCYgoCAACACQQhqEJWCgIAAIQEgAkEQaiSAgICAACABC2gBAn8jgICAgABBEGsiASSAgICAACABQQA6AA8QnYCAgAACQEEBQQEQmYCAgAAiAg0AQQFBARDwgYCAAAALIAAgAUEPaq03AwAgACACrTcDCCACQQFBARCagICAACABQRBqJICAgIAACx4AIABBACkClKvAgAA3AgggAEEAKQKMq8CAADcCAAseACAAQQApAoSrwIAANwIIIABBACkC/KrAgAA3AgALRAACQCAAKAIAQX9GDQAgASAAKAIEIAAoAggQooKAgAAPCyABKAIAIAEoAgQgACgCDCgCACIAKAIAIAAoAgQQiIKAgAALngIBBn8gACgCCCECAkACQCABQYABTw0AQQEhAwwBCwJAIAFBgBBPDQBBAiEDDAELQQNBBCABQYCABEkbIQMLAkAgAyAAKAIAIAJrTQ0AIAAgAiADQQFBARC3gYCAAAsgACgCBCACaiEEAkACQCABQYABSQ0AIAFBP3FBgH9yIQUgAUEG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IANqQQhqQQAgA2sQmYKAgABFDQEMAgsgACgCACEEQQAhAwNAIAJBCGogA2pBB2ogBEEPcS0AxefAgAA6AAAgA0F/aiEDIARBBHYiBA0AC0EBIQQgAUEBQbjnwIAAQQIgAkEIaiADakEIakEAIANrEJmCgIAADQELAkAgASgCAEHY5sCAAEECIAEoAgQoAgwRgoCAgACAgICAAEUNAEEBIQQMAQsgAEEEaiEDAkACQCABKAIIIgRBgICAEHENACAEQYCAgCBxDQEgAyABEKOCgIAAIQQMAgsgAygCACEEQQAhAwNAIAJBCGogA2pBB2ogBEEPcS0AtNLAgAA6AAAgA0F/aiEDIARBBHYiBA0ACyABQQFBuOfAgABBAiACQQhqIANqQQhqQQAgA2sQmYKAgAAhBAwBCyADKAIAIQRBACEDA0AgAkEIaiADakEHaiAEQQ9xLQDF58CAADoAACADQX9qIQMgBEEEdiIEDQALIAFBAUG458CAAEECIAJBCGogA2pBCGpBACADaxCZgoCAACEECyACQRBqJICAgIAAIAQLwgEBBX8jgICAgABBEGsiAiSAgICAAEEBIQMCQCABKAIAIgRBJyABKAIEIgUoAhAiARGDgICAAICAgIAADQBBASEDIAIgACgCAEEBQQAQjYKAgAACQAJAIAItAA0iAEGBAUkNACAEIAIoAgAgARGDgICAAICAgIAARQ0BDAILIAQgAiACLQAMIgZqIAAgBmsgBSgCDBGCgICAAICAgIAADQELIARBJyABEYOAgIAAgICAgAAhAwsgAkEQaiSAgICAACADCxMAQYvewIAAQTMgABCJgoCAAAALSgEBfyOAgICAAEEQayIDJICAgIAAIAMgATYCBCADIAA2AgAgA0HFgICAAK1CIIYgA62ENwMIQbmGwIAAIANBCGogAhCJgoCAAAALHAAgACgCACABIAAoAgQoAgwRg4CAgACAgICAAAscACABKAIAIAEoAgQgACgCACAAKAIEEIiCgIAAC34BAn8jgICAgABBEGsiAiSAgICAACAAKAIAIQNBACEAA0AgAkEIaiAAakEHaiADQQ9xLQC00sCAADoAACAAQX9qIQAgA0EEdiIDDQALIAFBAUG458CAAEECIAJBCGogAGpBCGpBACAAaxCZgoCAACEAIAJBEGokgICAgAAgAAumAgEFfwJAAkACQAJAIAJBA2pBfHEiBCACRw0AIANBeGohBUEAIQQMAQsgBCACayIEIAMgBCADSRshBAJAIANFDQBBACEGIAFB/wFxIQdBASEIA0AgByACIAZqLQAARg0EIAQgBkEBaiIGRw0ACwsgBCADQXhqIgVLDQELIAFB/wFxQYGChAhsIQYDQEGAgoQIIAIgBGoiBygCACAGcyIIayAIckGAgoQIIAdBBGooAgAgBnMiB2sgB3JxQYCBgoR4cUGAgYKEeEcNASAEQQhqIgQgBU0NAAsLAkAgAyAERg0AIAFB/wFxIQZBASEIA0ACQCAGIAIgBGotAABHDQAgBCEGDAMLIAMgBEEBaiIERw0ACwtBACEICyAAIAY2AgQgACAINgIACwsAQQAoAoTzwIAAC4gDAQN/AkACQAJAAkACQAJAAkACQAJAIAcgCFgNACAHIAh9IAhYDQUCQCAHIAZ9IAZYDQAgByAGQgGGfSAIQgGGWg0FCyAGIAhYDQggByAGIAh9Igh9IAhWDQggAyACSw0GIAEgA2ohCSADDQFBMSEKDAILIABBADYCAA8LQQAhCgJAAkADQCAJIApqIgtBf2otAABBOUcNASADIApBf2oiCmpFDQIMAAsLIAtBf2oiBSAFLQAAQQFqOgAAQQAgCmsiCkUNAiALQTAgCvwLAAwCCyABQTE6AABBMCEKIANBf2oiC0UNACABQQFqQTAgC/wLAAsgBEEBasEiBCAFwUwNACADIAJPDQAgCSAKOgAAIANBAWohAwsgAyACTQ0DQQAgAyACQajmwIAAEIqCgIAAAAsgAyACTQ0CQQAgAyACQcjmwIAAEIqCgIAAAAsgAEEANgIADwtBACADIAJBuObAgAAQioKAgAAACyAAIAQ7AQggACADNgIEIAAgATYCAA8LIABBADYCAAudCgIGfwJ+AkACQAJAAkACQAJAIAFBCEkNACABQQdxIgJFDQUgACgCoAEiA0EoSw0BAkAgAw0AIABBADYCoAEMBgsgA0ECdCIEQXxqIgVBAnZBAWoiBkEDcSEHIAJBAnQoAqTgwIAAIAJ2rSEIQgAhCSAAIQICQAJAIAVBDEkNACAGQfz///8HcSEFQgAhCSAAIQIDQCACIAI1AgAgCH4gCXwiCT4CACACQQRqIgYgBjUCACAIfiAJQiCIfCIJPgIAIAJBCGoiBiAGNQIAIAh+IAlCIIh8Igk+AgAgAkEMaiIGIAY1AgAgCH4gCUIgiHwiCT4CACAJQiCIIQkgAkEQaiECIAVBfGoiBQ0ACyAHRQ0BCyAHQQJ0IQUDQCACIAI1AgAgCH4gCXwiCT4CACACQQRqIQIgCUIgiCEJIAVBfGoiBQ0ACwsCQCAJUA0AIANBKEYNAyAAIARqIAmnNgIAIANBAWohAwsgACADNgKgAQwFCyAAKAKgASIGQShLDQICQCAGDQAgAEEANgKgASAADwsgAUECdDUCpODAgAAhCCAGQQJ0IgdBfGoiBUECdkEBaiIBQQNxIQNCACEJIAAhAgJAAkAgBUEMSQ0AIAFB/P///wdxIQVCACEJIAAhAgNAIAIgAjUCACAIfiAJfCIJPgIAIAJBBGoiASABNQIAIAh+IAlCIIh8Igk+AgAgAkEIaiIBIAE1AgAgCH4gCUIgiHwiCT4CACACQQxqIgEgATUCACAIfiAJQiCIfCIJPgIAIAlCIIghCSACQRBqIQIgBUF8aiIFDQALIANFDQELIANBAnQhBQNAIAIgAjUCACAIfiAJfCIJPgIAIAJBBGohAiAJQiCIIQkgBUF8aiIFDQALCwJAIAlQDQAgBkEoRg0EIAAgB2ogCac2AgAgBkEBaiEGCyAAIAY2AqABIAAPC0EAIANBKEHA1MCAABCKgoCAAAALQShBKEHA1MCAABCSgoCAAAALQQAgBkEoQcDUwIAAEIqCgIAAAAtBKEEoQcDUwIAAEJKCgIAAAAsCQAJAAkAgAUEIcUUNACAAKAKgASIDQShLDQECQAJAIAMNAEEAIQMMAQsgA0ECdCIEQXxqIgVBAnZBAWoiBkEDcSEHQgAhCCAAIQICQAJAIAVBDEkNACAGQfz///8HcSEFQgAhCCAAIQIDQCACIAI1AgBC4esXfiAIfCIIPgIAIAJBBGoiBiAGNQIAQuHrF34gCEIgiHwiCD4CACACQQhqIgYgBjUCAELh6xd+IAhCIIh8Igg+AgAgAkEMaiIGIAY1AgBC4esXfiAIQiCIfCIIPgIAIAhCIIghCCACQRBqIQIgBUF8aiIFDQALIAdFDQELIAdBAnQhBQNAIAIgAjUCAELh6xd+IAh8Igg+AgAgAkEEaiECIAhCIIghCCAFQXxqIgUNAAsLIAhQDQAgA0EoRg0DIAAgBGogCKc2AgAgA0EBaiEDCyAAIAM2AqABCwJAIAFBEHFFDQAgAEGY0cCAAEECEJaCgIAAGgsCQCABQSBxRQ0AIABBoNHAgABBAxCWgoCAABoLAkAgAUHAAHFFDQAgAEGs0cCAAEEFEJaCgIAAGgsCQCABQYABcUUNACAAQcDRwIAAQQoQloKAgAAaCwJAIAFBgAJxRQ0AIABB6NHAgABBExCWgoCAABoLIAAgARCXgoCAABogAA8LQQAgA0EoQcDUwIAAEIqCgIAAAAtBKEEoQcDUwIAAEJKCgIAAAAtfAgF/AX4jgICAgABBIGsiAySAgICAACADIAE2AgggAyAANgIMIANBiICAgACtQiCGIgQgA0EMaq2ENwMYIAMgBCADQQhqrYQ3AxBBypnAgAAgA0EQaiACEImCgIAAAAsMACAAIAEQs4KAgAALiAwBA38jgICAgABBIGsiAiSAgICAAAJAAkACQAJAAkAgAC0AAA4EAAECAwALIAIgACgCBDYCCCACIAEoAgBB3ubAgABBAiABKAIEKAIMEYKAgIAAgICAgAA6ABggAiABNgIUIAJBADoAGSACQRRqQfDmwIAAQQQgAkEIakHg5sCAABCUgoCAACEBIAIgAigCCEEAKAKE88CAACgCBBGBgICAAICAgIAAOgAPIAFBhOfAgABBBCACQQ9qQfTmwIAAEJSCgIAAIQEgAiACQQhqNgIQIAFBmOfAgABBByACQRBqQYjnwIAAEJSCgIAAIQMgAi0AGSIBIAItABgiBHIhACABQQFHDQMgBEEBcQ0DAkAgAygCACIBLQAKQYABcQ0AIAEoAgBBvdTAgABBAiABKAIEKAIMEYKAgIAAgICAgAAhAAwECyABKAIAQeTTwIAAQQEgASgCBCgCDBGCgICAAICAgIAAIQAMAwsgAC0AASEDQQEhACABKAIAQZ/nwIAAQQQgASgCBCgCDBGCgICAAICAgIAADQICQAJAIAEtAApBgAFxDQBBASEAIAEoAgBB8tPAgABBASABKAIEKAIMEYKAgIAAgICAgAANBEEJIQQCQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAIAMOLCorAAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8gISIjJCUmJygpKgtBGiEEDCoLQSwhBAwpC0E8IQQMKAtBzAAhBAwnC0HfACEEDCYLQfEAIQQMJQtB/gAhBAwkC0GIASEEDCMLQZkBIQQMIgtBpQEhBAwhC0GwASEEDCALQb4BIQQMHwtByQEhBAweC0HXASEEDB0LQeQBIQQMHAtB9gEhBAwbC0GJAiEEDBoLQZgCIQQMGQtBrwIhBAwYC0G8AiEEDBcLQcgCIQQMFgtB0QIhBAwVC0HbAiEEDBQLQecCIQQMEwtB8wIhBAwSC0GBAyEEDBELQY4DIQQMEAtBmwMhBAwPC0GuAyEEDA4LQbcDIQQMDQtBxgMhBAwMC0HTAyEEDAsLQeMDIQQMCgtB9wMhBAwJC0GDBCEEDAgLQY8EIQQMBwtBnQQhBAwGC0GpBCEEDAULQbQEIQQMBAtBxQQhBAwDC0HWBCEEDAILQdwEIQQMAQtBACEEC0HpBCAEayEDQQAhAAJAA0AgBCAAakGA6MCAAGotAABBIEYNASAEIABBAWoiAGpB6QRHDQALIAMhAAsgASgCACAEQYDowIAAaiAAIAEoAgQoAgwRgoCAgACAgICAAEUNAUEBIQAMBAsgASgCAEHz08CAAEECIAEoAgQoAgwRgoCAgACAgICAAA0DIAIgASkCADcCFCACQQE6ABBB6QQgA0EBdC8B/OzAgAAiBGshAyACIAJBEGo2AhxBACEAAkADQCAEIABqQYDowIAAai0AAEEgRg0BIAQgAEEBaiIAakHpBEcNAAsgAyEACwJAIAJBFGogBEGA6MCAAGogABCTgoCAAEUNAEEBIQAMBAsgAkEUakHv08CAAEECEJOCgIAARQ0AQQEhAAwDCyABKAIAQfHTwIAAQQEgASgCBCgCDBGCgICAAICAgIAAIQAMAgsgACgCBCEAIAEoAgBBo+fAgABBBSABKAIEKAIMEYKAgIAAgICAgAAhBCACQQA6ABkgAiAEOgAYIAIgATYCFCACQRRqQYTnwIAAQQQgAEEIakH05sCAABCUgoCAAEGY58CAAEEHIABBqOfAgAAQlIKAgAAhAyACLQAZIgEgAi0AGCIEciEAIAFBAUcNASAEQQFxDQECQCADKAIAIgEtAApBgAFxDQAgASgCAEG91MCAAEECIAEoAgQoAgwRgoCAgACAgICAACEADAILIAEoAgBB5NPAgABBASABKAIEKAIMEYKAgIAAgICAgAAhAAwBCyAAKAIEIAEQvYKAgAAhAAsgAkEgaiSAgICAACAAQQFxC6gBAQN/I4CAgIAAQRBrIgIkgICAgABBAyEDIAAtAAAiACEEAkAgAEEKSQ0AQQEhAyACIAAgAEHkAG4iBEHkAGxrQf8BcUEBdC8AwtzAgAA7AA4LAkACQCAARQ0AIARFDQELIAJBDWogA0F/aiIDaiAEQQF0LQDD3MCAADoAAAsgAUEBQQFBACACQQ1qIANqIANBA3MQmYKAgAAhAyACQRBqJICAgIAAIAMLYAECfyAAKAIEIQIgACgCACEDAkAgACgCCCIALQAARQ0AIANB2ubAgABBBCACKAIMEYKAgIAAgICAgABFDQBBAQ8LIAAgAUEKRjoAACADIAEgAigCEBGDgICAAICAgIAAC4QBAQJ/I4CAgIAAQRBrIgIkgICAgAAgAC0AACEDQQAhAANAIAJBDmogAGpBAWogA0EPcUHF58CAAGotAAA6AAAgAEF/aiEAIANBBHZBD3EiAw0ACyABQQFBuOfAgABBAiACQQ5qIABqQQJqQQAgAGsQmYKAgAAhACACQRBqJICAgIAAIAALIQACQCACRQ0AIAFBACAC/AsACyAAIAI2AgQgACABNgIAC8oCAQd/I4CAgIAAQRBrIgIkgICAgABBCiEDAkAgACgCACIEIARBH3UiAHMgAGsiBUHoB0kNAEEKIQMDQCACQQZqIANqIgZBfGogBSIAIABBkM4AbiIFQZDOAGxrIgdB//8DcUHkAG4iCEEBdC8AwtzAgAA7AAAgBkF+aiAHIAhB5ABsa0H//wNxQQF0LwDC3MCAADsAACADQXxqIQMgAEH/rOIESw0ACwsCQAJAIAVBCUsNACAFIQAMAQsgAkEGaiADQX5qIgNqIAUgBUH//wNxQeQAbiIAQeQAbGtB//8DcUEBdC8AwtzAgAA7AAALAkACQCAERQ0AIABFDQELIAJBBmogA0F/aiIDaiAAQQF0LQDD3MCAADoAAAsgASAEQX9zQR92QQFBACACQQZqIANqQQogA2sQmYKAgAAhAyACQRBqJICAgIAAIAMLFAAgACgCACAAKAIEIAEQuoKAgAAL/wYBD38jgICAgABBEGsiAySAgICAAEEBIQQCQCACKAIAIgVBIiACKAIEIgYoAhAiBxGDgICAAICAgIAADQACQAJAAkACQCABDQBBACEIQQAhAgwBC0EAIAFrIQlBACEIQQAhCiABIQsgACEMAkADQCAMIAtqIQ1BACECAkADQCAMIAJqIg4tAAAiD0GBf2pB/wFxQaEBSQ0BIA9BIkYNASAPQdwARg0BIAsgAkEBaiICRw0ACyAKIAtqIQIMAgsgDkEBaiEMAkACQCAOLAAAIg9Bf0wNACAPQf8BcSEPDAELIAwtAABBP3EhCyAPQR9xIRAgDkECaiEMAkAgD0FfSw0AIBBBBnQgC3IhDwwBCyALQQZ0IAwtAABBP3FyIQsgDkEDaiEMAkAgD0FwTw0AIAsgEEEMdHIhDwwBCyALQQZ0IAwtAABBP3FyIBBBEnRBgIDwAHFyIQ8gDkEEaiEMCyADIA9BAEEBEI2CgIAAAkAgAy0ADSIOIAMtAAwiEGsiEUH/AXFBAUYNAAJAAkAgCCAKIAJqIgtLDQAgCyABSw0AAkAgCCABRg0AAkAgCEUNACAAIAhqLAAAQb9/TA0CCyALIAlqRQ0AIAAgCmogAmosAABBv39MDQELIAUgACAIaiAKIAhrIAJqIAYoAgwiCxGCgICAAICAgIAARQ0BDAcLIAAgASAIIAtB4OfAgAAQpIKAgAAACwJAAkAgDkGBAUkNACAFIAMoAgAgBxGDgICAAICAgIAADQcMAQsgBSADIBBqIBEgCxGCgICAAICAgIAADQYLAkACQCAPQYABTw0AQQEhDgwBCwJAIA9BgBBPDQBBAiEODAELQQNBBCAPQYCABEkbIQ4LIA4gCmogAmohCAsCQAJAIA9BgAFPDQBBASEPDAELAkAgD0GAEE8NAEECIQ8MAQtBA0EEIA9BgIAESRshDwsgDyAKaiIPIAJqIQogDSAMayILDQALIA8gAmohAgsgCCACSw0BIAIgAUsNASAIIAFGDQACQCAIRQ0AIAAgCGosAABBv39MDQILIAIgAUYNACAAIAJqLAAAQUBIDQELIAUgACAIaiACIAhrIAYoAgwRgoCAgACAgICAAA0CIAVBIiAHEYOAgIAAgICAgAAhBAwCCyAAIAEgCCACQfDnwIAAEKSCgIAAAAtBASEECyADQRBqJICAgIAAIAQLkQICAn8BfiOAgICAAEEQayICJICAgIAAIAAoAgAhAAJAAkACQCABKAIIIgNBgICAEHENACADQYCAgCBxDQEgACABEIaCgIAAIQAMAgsgACkDACEEQQAhAANAIAIgAGpBD2ogBKdBD3EtALTSwIAAOgAAIABBf2ohACAEQgSIIgRCAFINAAsgAUEBQbjnwIAAQQIgAiAAakEQakEAIABrEJmCgIAAIQAMAQsgACkDACEEQQAhAANAIAIgAGpBD2ogBKdBD3EtAMXnwIAAOgAAIABBf2ohACAEQgSIIgRCAFINAAsgAUEBQbjnwIAAQQIgAiAAakEQakEAIABrEJmCgIAAIQALIAJBEGokgICAgAAgAAvMAgMCfwN+An8jgICAgABBIGsiAiSAgICAAEEUIQMCQCAAKQMAIgQgBEI/hyIFhSAFfSIGQugHVA0AQRQhAwNAIAJBDGogA2oiAEF8aiAGIgUgBUKQzgCAIgZCkM4Afn2nIgdB//8DcUHkAG4iCEEBdC8AwtzAgAA7AAAgAEF+aiAHIAhB5ABsa0H//wNxQQF0LwDC3MCAADsAACADQXxqIQMgBUL/rOIEVg0ACwsCQCAGQglYDQAgAkEMaiADQX5qIgNqIAanIgAgAEH//wNxQeQAbiIAQeQAbGtB//8DcUEBdC8AwtzAgAA7AAAgAK0hBgsCQAJAIARQDQAgBlANAQsgAkEMaiADQX9qIgNqIAanQQF0LQDD3MCAADoAAAsgASAEQn9VQQFBACACQQxqIANqQRQgA2sQmYKAgAAhAyACQSBqJICAgIAAIAMLjwIBA38jgICAgABBEGsiAiSAgICAACABKAIAQbrnwIAAQQYgASgCBCgCDBGCgICAAICAgIAAIQMgAkEAOgANIAIgAzoADCACIAE2AgggAkEIakGE58CAAEEEIABBEGpB9ObAgAAQlIKAgABBwOfAgABBBSAAKAIAIAAoAgQQlIKAgAAhBCACLQANIgAgAi0ADCIDciEBAkAgAEEBRw0AIANBAXENAAJAIAQoAgAiAS0ACkGAAXENACABKAIAQb3UwIAAQQIgASgCBCgCDBGCgICAAICAgIAAIQEMAQsgASgCAEHk08CAAEEBIAEoAgQoAgwRgoCAgACAgICAACEBCyACQRBqJICAgIAAIAFBAXELjgIBAX8jgICAgABBIGsiAiSAgICAAAJAAkACQAJAAkAgAC0AAA4EAAECAwALIAIgACgCBDYCCCACIAJBCGo2AgwgAkHJgICAAK1CIIYgAkEIaq2ENwMYIAJByoCAgACtQiCGIAJBDGqthDcDECABKAIAIAEoAgRBoprAgAAgAkEQahCIgoCAACEADAMLIAEoAgAgAC0AASIAQQJ0KAKA7sCAACAALQDU7cCAACABKAIEKAIMEYKAgIAAgICAgAAhAAwCCyABIAAoAgQiACgCACAAKAIEEKGCgIAAIQAMAQsgACgCBCIAKAIAIAEgACgCBCgCEBGDgICAAICAgIAAIQALIAJBIGokgICAgAAgAAsjACAAKAIAKAIAIAFBACgChPPAgAAoAgARg4CAgACAgICAAAuEAQECfyOAgICAAEEQayICJICAgIAAIAAtAAAhA0EAIQADQCACQQ5qIABqQQFqIANBD3FBtNLAgABqLQAAOgAAIABBf2ohACADQQR2QQ9xIgMNAAsgAUEBQbjnwIAAQQIgAkEOaiAAakECakEAIABrEJmCgIAAIQAgAkEQaiSAgICAACAAC1ACAn8BfCABKAIIIgJBgICAAXEhAyAAKwMAIQQCQCACQYCAgIABcQ0AIAEgBCADQQBHQQAQhYKAgAAPCyABIAQgA0EARyABLwEOEIKCgIAAC34BAn8jgICAgABBEGsiAiSAgICAACAAKAIAIQNBACEAA0AgAkEIaiAAakEHaiADQQ9xLQDF58CAADoAACAAQX9qIQAgA0EEdiIDDQALIAFBAUG458CAAEECIAJBCGogAGpBCGpBACAAaxCZgoCAACEAIAJBEGokgICAgAAgAAtnAQJ/I4CAgIAAQRBrIgIkgICAgAAgASgCBCEDIAEoAgAhASACIAAoAgA2AgQgAkHKgICAAK1CIIYgAkEEaq2ENwMIIAEgA0HpmsCAACACQQhqEIiCgIAAIQEgAkEQaiSAgICAACABCxwAIAAoAgAgACgCBCAAKAIIEYSAgIAAgICAgAALjAIBAn8jgICAgABBEGsiAiSAgICAAAJAAkACQCABKAIIIgNBgICAEHENACADQYCAgCBxDQEgACABELiCgIAAIQAMAgsgACgCACEDQQAhAANAIAJBCGogAGpBB2ogA0EPcS0AtNLAgAA6AAAgAEF/aiEAIANBBHYiAw0ACyABQQFBuOfAgABBAiACQQhqIABqQQhqQQAgAGsQmYKAgAAhAAwBCyAAKAIAIQNBACEAA0AgAkEIaiAAakEHaiADQQ9xLQDF58CAADoAACAAQX9qIQAgA0EEdiIDDQALIAFBAUG458CAAEECIAJBCGogAGpBCGpBACAAaxCZgoCAACEACyACQRBqJICAgIAAIAALtAEBAX8jgICAgABBIGsiAiSAgICAAAJAAkAgAC0ABEEBRw0AIAIgAC0ABToADyACQYiAgIAArUIghiAArYQ3AxggAkGigICAAK1CIIYgAkEPaq2ENwMQIAEoAgAgASgCBEGAgMCAACACQRBqEIiCgIAAIQAMAQsgAkGIgICAAK1CIIYgAK2ENwMQIAEoAgAgASgCBEGxgMCAACACQRBqEIiCgIAAIQALIAJBIGokgICAgAAgAAscACAAKAIAIAEgACgCBCgCEBGDgICAAICAgIAACxkAIAAoAgAiACAAKAIMEYWAgIAAgICAgAALLQACQCAALQAADQAgAUHV58CAAEEFEKGCgIAADwsgAUHa58CAAEEEEKGCgIAACw4AIAIgACABEKGCgIAAC6kCAQR/I4CAgIAAQRBrIgIkgICAgAAgACgCACEAAkACQCABLQALQRhxDQAgASgCACAAIAEoAgQoAhARg4CAgACAgICAACEADAELIAJBADYCDAJAAkAgAEGAAUkNACAAQT9xQYB/ciEDIABBBnYhBAJAIABBgBBPDQAgAiADOgANIAIgBEHAAXI6AAxBAiEADAILIABBDHYhBSAEQT9xQYB/ciEEAkAgAEH//wNLDQAgAiADOgAOIAIgBDoADSACIAVB4AFyOgAMQQMhAAwCCyACIAM6AA8gAiAEOgAOIAIgBUE/cUGAf3I6AA0gAiAAQRJ2QXByOgAMQQQhAAwBCyACIAA6AAxBASEACyABIAJBDGogABChgoCAACEACyACQRBqJICAgIAAIAALxAQBAn9BCSECAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQCAALQAADiwqKwABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZGhscHR4fICEiIyQlJicoKSoLQRohAgwqC0EsIQIMKQtBPCECDCgLQcwAIQIMJwtB3wAhAgwmC0HxACECDCULQf4AIQIMJAtBiAEhAgwjC0GZASECDCILQaUBIQIMIQtBsAEhAgwgC0G+ASECDB8LQckBIQIMHgtB1wEhAgwdC0HkASECDBwLQfYBIQIMGwtBiQIhAgwaC0GYAiECDBkLQa8CIQIMGAtBvAIhAgwXC0HIAiECDBYLQdECIQIMFQtB2wIhAgwUC0HnAiECDBMLQfMCIQIMEgtBgQMhAgwRC0GOAyECDBALQZsDIQIMDwtBrgMhAgwOC0G3AyECDA0LQcYDIQIMDAtB0wMhAgwLC0HjAyECDAoLQfcDIQIMCQtBgwQhAgwIC0GPBCECDAcLQZ0EIQIMBgtBqQQhAgwFC0G0BCECDAQLQcUEIQIMAwtB1gQhAgwCC0HcBCECDAELQQAhAgtB6QQgAmshA0EAIQACQANAIAIgAGpBgOjAgABqLQAAQSBGDQEgAiAAQQFqIgBqQekERw0ACyADIQALIAEoAgAgAkGA6MCAAGogACABKAIEKAIMEYKAgIAAgICAgAALBABBAAsEAEEACwQAQSsLFAAgAEHw1MCAACABIAIQiIKAgAALSgEDf0EAIQMCQCACRQ0AAkADQCAALQAAIgQgAS0AACIFRw0BIABBAWohACABQQFqIQEgAkF/aiICRQ0CDAALCyAEIAVrIQMLIAMLbgEGfiAAIANC/////w+DIgUgAUL/////D4MiBn4iByADQiCIIgggBn4iBiAFIAFCIIgiCX58IgVCIIZ8Igo3AwAgACAIIAl+IAUgBlStQiCGIAVCIIiEfCAKIAdUrXwgBCABfiADIAJ+fHw3AwgLC5tzAgBBgIDAAAuwbxppbnZhbGlkIHV0Zi04IHNlcXVlbmNlIG9mIMASIGJ5dGVzIGZyb20gaW5kZXggwAAqaW5jb21wbGV0ZSB1dGYtOCBieXRlIHNlcXVlbmNlIGZyb20gaW5kZXggwAAWc2xpY2UgaW5kZXggc3RhcnRzIGF0IMANIGJ1dCBlbmRzIGF0IMAAFWJ5dGUgcmFuZ2Ugc3RhcnRzIGF0IMANIGJ1dCBlbmRzIGF0IMAAIGluZGV4IG91dCBvZiBib3VuZHM6IHRoZSBsZW4gaXMgwBIgYnV0IHRoZSBpbmRleCBpcyDAABFzdGFydCBieXRlIGluZGV4IMAnIGlzIG91dCBvZiBib3VuZHMgZm9yIHN0cmluZyBvZiBsZW5ndGggwAAPZW5kIGJ5dGUgaW5kZXggwCcgaXMgb3V0IG9mIGJvdW5kcyBmb3Igc3RyaW5nIG9mIGxlbmd0aCDAABJyYW5nZSBzdGFydCBpbmRleCDAIiBvdXQgb2YgcmFuZ2UgZm9yIHNsaWNlIG9mIGxlbmd0aCDAABByYW5nZSBlbmQgaW5kZXggwCIgb3V0IG9mIHJhbmdlIGZvciBzbGljZSBvZiBsZW5ndGggwAAHc3RyaW5nIMAAEWFuIGFycmF5IG9mIHNpemUgwADAGSwgZXhwZWN0ZWQgMCBvciAxLCBmb3VuZCDAAMAILCBmb3VuZCDAAA9pbnZhbGlkIGxlbmd0aCDACywgZXhwZWN0ZWQgwAAPaW52YWxpZCB2YWx1ZTogwAssIGV4cGVjdGVkIMAAEGFzc2VydGlvbiBgbGVmdCDAFyByaWdodGAgZmFpbGVkCiAgbGVmdDogwAkKIHJpZ2h0OiDAABBhc3NlcnRpb24gYGxlZnQgwBAgcmlnaHRgIGZhaWxlZDogwAkKICBsZWZ0OiDACQogcmlnaHQ6IMAACmlvIGVycm9yOiDAAEhjYW5ub3QgYWNjZXNzIGEgVGhyZWFkIExvY2FsIFN0b3JhZ2UgdmFsdWUgZHVyaW5nIG9yIGFmdGVyIGRlc3RydWN0aW9uOiDAABdzdHJlYW1pbmcgcmVhZCBmYWlsZWQ6IMAAwAI6IMAAL2NhcmdvL3JlZ2lzdHJ5LzI1Y2RkNTdmYWU5ZjA0NjIvaGFzaGJyb3duLTAuMTcuMS9zcmMvcmF3LnJzAC9ydXN0Yy80ZmU4M2Q4MzdkNGZiNjNmMGM0OWU5YmY1Yzc0ZWEwN2NiOGNlZDI1L2xpYnJhcnkvY29yZS9zcmMvbnVtL2ltcC9mbHQyZGVjL3N0cmF0ZWd5L2dyaXN1LnJzAC9ydXN0Yy80ZmU4M2Q4MzdkNGZiNjNmMGM0OWU5YmY1Yzc0ZWEwN2NiOGNlZDI1L2xpYnJhcnkvYWxsb2Mvc3JjL2ZtdC5ycwAvd29ya3NwYWNlL3NjcmF0Y2gvMjRlNDJlMTk5OGZlL2J1aWxkL2NhcmdvL3JlZ2lzdHJ5L3NyYy9pbmRleC5jcmF0ZXMuaW8tMTk0OWNmOGM2YjViNTU3Zi9zaGEyLTAuMTAuOS9zcmMvc2hhMjU2L3NvZnQucnMAL3J1c3RjLzRmZTgzZDgzN2Q0ZmI2M2YwYzQ5ZTliZjVjNzRlYTA3Y2I4Y2VkMjUvbGlicmFyeS9jb3JlL3NyYy9udW0vaW1wL2RpeV9mbG9hdC5ycwAvd29ya3NwYWNlL3NjcmF0Y2gvMjRlNDJlMTk5OGZlL2J1aWxkL2NhcmdvL3JlZ2lzdHJ5L3NyYy9pbmRleC5jcmF0ZXMuaW8tMTk0OWNmOGM2YjViNTU3Zi9zZXJkZV93aXRoLTMuMjUuMC9zcmMvdXRpbHMucnMAL3J1c3RjLzRmZTgzZDgzN2Q0ZmI2M2YwYzQ5ZTliZjVjNzRlYTA3Y2I4Y2VkMjUvbGlicmFyeS9zdGQvc3JjL3N5cy9zeW5jL3J3bG9jay9ub190aHJlYWRzLnJzAC9ydXN0Yy80ZmU4M2Q4MzdkNGZiNjNmMGM0OWU5YmY1Yzc0ZWEwN2NiOGNlZDI1L2xpYnJhcnkvY29yZS9zcmMvc2xpY2UvaXRlci5ycwAvcnVzdGMvNGZlODNkODM3ZDRmYjYzZjBjNDllOWJmNWM3NGVhMDdjYjhjZWQyNS9saWJyYXJ5L2NvcmUvc3JjL251bS9pbXAvZmx0MmRlYy9zdHJhdGVneS9kcmFnb24ucnMAL3J1c3RjLzRmZTgzZDgzN2Q0ZmI2M2YwYzQ5ZTliZjVjNzRlYTA3Y2I4Y2VkMjUvbGlicmFyeS9jb3JlL3NyYy9udW0vaW1wL2JpZ251bS5ycwAvcnVzdGMvNGZlODNkODM3ZDRmYjYzZjBjNDllOWJmNWM3NGVhMDdjYjhjZWQyNS9saWJyYXJ5L3N0ZC9zcmMvdGhyZWFkL2xvY2FsLnJzAC93b3Jrc3BhY2Uvc2NyYXRjaC8yNGU0MmUxOTk4ZmUvYnVpbGQvY2FyZ28vcmVnaXN0cnkvc3JjL2luZGV4LmNyYXRlcy5pby0xOTQ5Y2Y4YzZiNWI1NTdmL3NoYTItMC4xMC45L3NyYy9jb3JlX2FwaS5ycwAvcnVzdGMvNGZlODNkODM3ZDRmYjYzZjBjNDllOWJmNWM3NGVhMDdjYjhjZWQyNS9saWJyYXJ5L2NvcmUvc3JjL2lvL2JvcnJvd2VkX2J1Zi5ycwAvd29ya3NwYWNlL3NjcmF0Y2gvMjRlNDJlMTk5OGZlL2J1aWxkL2NhcmdvL3JlZ2lzdHJ5L3NyYy9pbmRleC5jcmF0ZXMuaW8tMTk0OWNmOGM2YjViNTU3Zi9kaWdlc3QtMC4xMC43L3NyYy9jb3JlX2FwaS9jdF92YXJpYWJsZS5ycwAvd29ya3NwYWNlL3NjcmF0Y2gvMjRlNDJlMTk5OGZlL2J1aWxkL2NhcmdvL3JlZ2lzdHJ5L3NyYy9pbmRleC5jcmF0ZXMuaW8tMTk0OWNmOGM2YjViNTU3Zi9mcmVlbmV0LXN0ZGxpYi0wLjguNS9zcmMvY29udHJhY3RfaW50ZXJmYWNlL3dhc21faW50ZXJmYWNlLnJzAC9ydXN0Yy80ZmU4M2Q4MzdkNGZiNjNmMGM0OWU5YmY1Yzc0ZWEwN2NiOGNlZDI1L2xpYnJhcnkvY29yZS9zcmMvZm10L21vZC5ycwAvcnVzdGMvNGZlODNkODM3ZDRmYjYzZjBjNDllOWJmNWM3NGVhMDdjYjhjZWQyNS9saWJyYXJ5L2NvcmUvc3JjL3N0ci9tb2QucnMAL3J1c3RjLzRmZTgzZDgzN2Q0ZmI2M2YwYzQ5ZTliZjVjNzRlYTA3Y2I4Y2VkMjUvbGlicmFyeS9hbGxvYy9zcmMvcmF3X3ZlYy9tb2QucnMAL3J1c3RjLzRmZTgzZDgzN2Q0ZmI2M2YwYzQ5ZTliZjVjNzRlYTA3Y2I4Y2VkMjUvbGlicmFyeS9jb3JlL3NyYy9udW0vaW1wL2ZsdDJkZWMvbW9kLnJzAC9ydXN0Yy80ZmU4M2Q4MzdkNGZiNjNmMGM0OWU5YmY1Yzc0ZWEwN2NiOGNlZDI1L2xpYnJhcnkvYWxsb2Mvc3JjL2lvL3JlYWQucnMAL3dvcmtzcGFjZS9zY3JhdGNoLzI0ZTQyZTE5OThmZS9idWlsZC9jYXJnby9yZWdpc3RyeS9zcmMvaW5kZXguY3JhdGVzLmlvLTE5NDljZjhjNmI1YjU1N2YvYmluY29kZS0xLjMuMy9zcmMvZGUvcmVhZC5ycwAvY2FyZ28vcmVnaXN0cnkvMjVjZGQ1N2ZhZTlmMDQ2Mi9kbG1hbGxvYy0wLjIuMTQvc3JjL2RsbWFsbG9jLnJzAGNvbnRyYWN0cy9tZWRpYS1vYmplY3Qvc3JjL2xpYi5ycwAvd29ya3NwYWNlL3NjcmF0Y2gvMjRlNDJlMTk5OGZlL2J1aWxkL2NhcmdvL3JlZ2lzdHJ5L3NyYy9pbmRleC5jcmF0ZXMuaW8tMTk0OWNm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AAAAHAAAABoAAAAdAAAAZGVzY3JpcHRpb24oKSBpcyBkZXByZWNhdGVkOyB1c2UgRGlzcGxhedGvQv49uYaXDXy2CU1lgED/////c3RyaW5nIGlzIG5vdCB2YWxpZCB1dGY4aW52YWxpZCB1OCB3aGlsZSBkZWNvZGluZyBib29sY2hhciBpcyBub3QgdmFsaWR0YWcgZm9yIGVudW0gaXMgbm90IHZhbGlkQmluY29kZSBkb2Vzbid0IHN1cHBvcnQgc2VyZGU6OkRlc2VyaWFsaXplcjo6ZGVzZXJpYWxpemVfYW55dGhlIHNpemUgbGltaXQgaGFzIGJlZW4gcmVhY2hlZEJpbmNvZGUgY2FuIG9ubHkgZW5jb2RlIHNlcXVlbmNlcyBhbmQgbWFwcyB0aGF0IGhhdmUgYSBrbm93YWJsZSBzaXplIGFoZWFkIG9mIHRpbWVCaW5jb2RlIGRvZXMgbm90IHN1cHBvcnQgdGhlIHNlcmRlOjpEZXNlcmlhbGl6ZXI6OmRlc2VyaWFsaXplX2FueSBtZXRob2RkZXNjcmlwdGlvbigpIGlzIGRlcHJlY2F0ZWQ7IHVzZSBEaXNwbGF5Ynl0ZSBhcnJheXVuaXQgdmFsdWVPcHRpb24gdmFsdWVuZXd0eXBlIHN0cnVjdHNlcXVlbmNlbWFwZW51bXVuaXQgdmFyaWFudG5ld3R5cGUgdmFyaWFudHR1cGxlIHZhcmlhbnRzdHJ1Y3QgdmFyaWFudC4wAAAAAAAACAAAAAQAAAApAAAAKgAAACsAAADKBRAATgAAAAsIAAARAAAALgAAAAwAAAAEAAAALwAAADAAAAAxAAAAAAAAAAgAAAAEAAAAMgAAADMAAAA0AAAANQAAADYAAAAQAAAABAAAADcAAAA4AAAAOQAAADoAAAAkV/wWQDTUpnQWbrjnoc6fvocT+tnZds9Ox1iyuq+MRmFzc2VydGlvbiBmYWlsZWQ6IHBzaXplID49IHNpemUgKyBtaW5fb3ZlcmhlYWQAAAsLEABAAAAA6QQAAAkAAABhc3NlcnRpb24gZmFpbGVkOiBwc2l6ZSA8PSBzaXplICsgbWF4X292ZXJoZWFkAAALCxAAQAAAAO8EAAANAAAACwsQAEAAAABNBQAAHgAAAHJ3bG9jayBvdmVyZmxvd2VkIHJlYWQgbG9ja3NsBRAAXQAAAB4AAAAsAAAAAAAAAAgAAAAEAAAAOwAAAEFjY2Vzc0Vycm9yAC4AAAAMAAAABAAAADwAAAByd2xvY2sgaGFzIG5vdCBiZWVuIGxvY2tlZCBmb3IgcmVhZGluZwAAbAUQAF0AAABHAAAACQAAAEhhc2ggdGFibGUgY2FwYWNpdHkgb3ZlcmZsb3c7AxAAPAAAACQAAAAoAAAAAAAAAAAAAAABAAAAPwAAAGNhcGFjaXR5IG92ZXJmbG93AAAAngkQAFAAAAAdAAAABQAAAEAAAAAMAAAABAAAAEEAAABCAAAAQwAAAGEgZm9ybWF0dGluZyB0cmFpdCBpbXBsZW1lbnRhdGlvbiByZXR1cm5lZCBhbiBlcnJvciB3aGVuIHRoZSB1bmRlcmx5aW5nIHN0cmVhbSBkaWQgbm90AADbAxAASAAAAJECAAAOAAAARXJyb3ICAgICAgICAgICAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgIAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeAMAADAFIAAOB2ABSRLgAp0WYCgWH2AtKiQgN3QrYDz0LOA8jaQgPSym4EOk12BEbvogS9D94Es3ByFOmiNhW0QlIYWHJmGFkC+hhVY0wYX7QyGGR0ZhhgBhoYYAaMGGOWoBh0BtIYfbjAGKkpFhjPCvIY0psYGN/LJhjgC8oY8AzMGPtM4BkUbSYZGn1mGTzNdhmYzaoZkA3+GZkOLBmtDkAZ5x7MGeAPCBotr2gatY+qGuAADiseCmQrQfuGK0rs6itOHr4rRe7iK1APhitR76grUAAKO1SxPDtXo047UA0CO2QPxDtv7/Y7b+/5S2AAIGBAcBAQEUAQABJgE4ATkGGwQGCwABPAJlDjsCMQIPARwCAQELBSIF7QEIAgICFgEHAQEDBAIJAgICBAgBBAIBBQIZAgMBBgQCAhYBBwECAQIBAgIBAQUEAgIDAwEHBAEBBxEKAwEJAQMBFgEHAQIBBQIKAQMBAwIBDwQCDAcHAQMBCAICAhYBBwECAQUCCQICAgMFBQQCAQUCEgoCAQYDAwEEAwIBAQECAwIDAwMMBAUDAwEEAgEGAQ4VBQ0BAwEXARACCQEDAQQHAgEDAQICBAIKBxYBAwEXAQoBBQIJAQMBBAcCBQMBBAIKAQMMDQEDATMBAwEGBBACGgEDARIDGAEJAQECBwMBBAYBAQEIBgoCAww6BB0lAgEBAQUBGAEBARcCBQEBAQcBCgIEIEgBJAQnASQBDwENJcYBAQUBAgABBAIHAQEBBAIpAQQCIQEEAgcBAQEEAg8BOQEEAkMCIAMaBlYCBgIAA1kHFgkYCRQMDQEDAQIMXgIKBgoGGgZZBysFRgofAQwEDAQBAyoCBQssBBoGCwM+AkEBHQILBgoGDgJBD00Bpgg8Aw8DPgUrAgsIKwUAAgYCJgIGAggBAQEBAQEBHwI1AQ8BDgIGARMCAwEJAWUBDAJRCyEPjAQAFgsVAAIABS0BAQUBAjgHAg4YCQcBBwEHAQcBBwEHAQcBBwF+AgQcGgFZDNYaUAFWAmcFKwFeAVYJMAEAAzcJABS4CN4EAQ48AwoGOAhGCAwGdAseA04BCwQhATcJDgIKAmcYHAoGAgYCBgkHAQcBPgJ+AgoGAAwXBDEEAAJqJgcMBQUaAQUBAQECAQIBACAqBjMBEwEEBAUBhwIBAb4DBgIGAgYCAwMHAQcKBQIMARoBEwECAQ8CDiJ7BQMELQNYAQ0DAS8ugh0DMQ8cBCQJHgUrBR4BJQQOKp4CCgYkBCQEKAg0CwwBDwEHAQIBCwEPAQcBAgM0DAAJFgoIGAYBKgEOQAYCAQEsAQIDAQIXAUgICTATAQIFIQMbBRsmOAQUAjIBAgUIAQMBHQIDBAoHCQdAICcEDAk2Ax0CGwUaBwQMB1BJNzMNMwcuCAoGJgMdCALQHwEqAQMCAhAGASYBOAgqFhomHBQXCU4EJAlECgECGQcKBjUBEggnCWABFAsSAS8+BwEBAQQBDwELBjsFCgYEAQgCAgIWAQcBAgEFAQoCAgIDAgEGAQUHAgcDBQsKAQECAQEmAQoBAQIBAQQBCgECCAIdXAEFHkgICqY2AiYiRQsKBg0TOgYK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b3QgY29ubmVjdGVkYWRkcmVzcyBpbiB1c2VhZGRyZXNzIG5vdCBhdmFpbGFibGVuZXR3b3JrIGRvd25icm9rZW4gcGlwZWVudGl0eSBhbHJlYWR5IGV4aXN0c29wZXJhdGlvbiB3b3VsZCBibG9ja25vdCBhIGRpcmVjdG9yeWlzIGEgZGlyZWN0b3J5ZGlyZWN0b3J5IG5vdCBlbXB0eXJlYWQtb25seSBmaWxlc3lzdGVtIG9yIHN0b3JhZ2UgbWVkaXVtZmlsZXN5c3RlbSBsb29wIG9yIGluZGlyZWN0aW9uIGxpbWl0IChlLmcuIHN5bWxpbmsgbG9vcClzdGFsZSBuZXR3b3JrIGZpbGUgaGFuZGxlaW52YWxpZCBpbnB1dCBwYXJhbWV0ZXJpbnZhbGlkIGRhdGF0aW1lZCBvdXR3cml0ZSB6ZXJvbm8gc3RvcmFnZSBzcGFjZXNlZWsgb24gdW5zZWVrYWJsZSBmaWxlcXVvdGEgZXhjZWVkZWRmaWxlIHRvbyBsYXJnZXJlc291cmNlIGJ1c3lleGVjdXRhYmxlIGZpbGUgYnVzeWRlYWRsb2NrY3Jvc3MtZGV2aWNlIGxpbmsgb3IgcmVuYW1ldG9vIG1hbnkgbGlua3NpbnZhbGlkIGZpbGVuYW1lYXJndW1lbnQgbGlzdCB0b28gbG9uZ29wZXJhdGlvbiBpbnRlcnJ1cHRlZHVuc3VwcG9ydGVkdW5leHBlY3RlZCBlbmQgb2YgZmlsZW91dCBvZiBtZW1vcnlpbiBwcm9ncmVzc3RvbyBtYW55IG9wZW4gZmlsZXNpbnB1dC9vdXRwdXQgZXJyb3JvdGhlciBlcnJvcnVuY2F0ZWdvcml6ZWQgZXJyb3IAAFIJEABLAAAA6AEAABQAAABjYWxsZWQgYE9wdGlvbjo6dW53cmFwKClgIG9uIGEgYE5vbmVgIHZhbHVlPT0hPW1hdGNoZXMwMDAxMDIwMzA0MDUwNjA3MDgwOTEwMTExMjEzMTQxNTE2MTcxODE5MjAyMTIyMjMyNDI1MjYyNzI4MjkzMDMxMzIzMzM0MzUzNjM3MzgzOTQwNDE0MjQzNDQ0NTQ2NDc0ODQ5NTA1MTUyNTM1NDU1NTY1NzU4NTk2MDYxNjI2MzY0NjU2NjY3Njg2OTcwNzE3MjczNzQ3NTc2Nzc3ODc5ODA4MTgyODM4NDg1ODY4Nzg4ODk5MDkxOTI5Mzk0OTU5Njk3OTg5OS5hdHRlbXB0IHRvIGRpdmlkZSBieSB6ZXJvTwAAAFAAAABRAAAAYXNzZXJ0aW9uIGZhaWxlZDogIWJ1Zi5pc19lbXB0eSgpAAAA7wkQAFcAAAC3AAAABQAAAGFzc2VydGlvbiBmYWlsZWQ6IGJ1ZlswXSA+IGInMCcA7wkQAFcAAAC4AAAABQAAAO8JEABXAAAAuQAAAAUAAABhc3NlcnRpb24gZmFpbGVkOiBkLm1hbnQgPiAweAMQAGIAAADeAQAABQAAAGFzc2VydGlvbiBmYWlsZWQ6IGQubWFudCA8ICgxIDw8IDYxKXgDEABiAAAA3wEAAAUAAAB4AxAAYgAAAOABAAAFAAAAeAMQAGIAAAB/AAAAFQAAAAEAAAAKAAAAZAAAAOgDAAAQJwAAoIYBAEBCDwCAlpgAAOH1BQDKmjt4AxAAYgAAADUCAAARAAAAeAMQAGIAAAA4AgAACQAAAHgDEABiAAAAbgIAAAkAAAB4AxAAYgAAAKsAAAAFAAAAYXNzZXJ0aW9uIGZhaWxlZDogZC5taW51cyA+IDAAAAB4AxAAYgAAAKwAAAAFAAAAYXNzZXJ0aW9uIGZhaWxlZDogZC5wbHVzID4gMHgDEABiAAAArQAAAAUAAAB4AxAAYgAAALAAAAAFAAAAYXNzZXJ0aW9uIGZhaWxlZDogZC5tYW50ICsgZC5wbHVzIDwgKDEgPDwgNjEpAAAAeAMQAGIAAACxAAAABQAAAHgDEABiAAAADAEAABEAAAB4AxAAYgAAAA8BAAAJAAAAeAMQAGIAAABCAQAACQAAAGFzc2VydGlvbiBmYWlsZWQ6IGQubWFudC5jaGVja2VkX3N1YihkLm1pbnVzKS5pc19zb21lKCkAeAMQAGIAAACvAAAABQAAAGFzc2VydGlvbiBmYWlsZWQ6IGQubWFudC5jaGVja2VkX2FkZChkLnBsdXMpLmlzX3NvbWUoKQAAeAMQAGIAAACuAAAABQAAABkGEABjAAAALQEAAAUAAAAZBhAAYwAAAC4BAAAFAAAAGQYQAGMAAAAvAQAABQAAABkGEABjAAAAlAEAACQAAAAZBhAAYwAAAJkBAAAvAAAAGQYQAGMAAACmAQAAEgAAABkGEABjAAAAiAEAAA0AAAAZBhAAYwAAAG4BAAAiAAAAGQYQAGMAAAAxAQAABQAAABkGEABjAAAAMAEAAAUAAAAZBhAAYwAAAJgAAAAFAAAAGQYQAGMAAACZAAAABQAAABkGEABjAAAAmgAAAAUAAAAZBhAAYwAAAJ0AAAAFAAAAGQYQAGMAAADkAAAACQAAABkGEABjAAAAHQEAAA0AAAAZBhAAYwAAACQBAAASAAAAGQYQAGMAAACcAAAABQAAABkGEABjAAAAmwAAAAUAAAB4AxAAYgAAAPECAAAmAAAAeAMQAGIAAADlAgAAJgAAAHgDEABiAAAAzgIAACYAAAAuLiAgICBPcwAAAAAEAAAABAAAAFIAAABjb2RlAAAAAAEAAAABAAAAUwAAAGtpbmQAAAAABAAAAAQAAABUAAAAbWVzc2FnZUtpbmRFcnJvcgAAAAAIAAAABAAAAFUAAAAweEN1c3RvbWVycm9yMDEyMzQ1Njc4OUFCQ0RFRmZhbHNldHJ1ZQAABgkQAEsAAABCCwAAJgAAAAYJEABLAAAASwsAABoAAABOb3RGb3VuZCBQZXJtaXNzaW9uRGVuaWVkIENvbm5lY3Rpb25SZWZ1c2VkIENvbm5lY3Rpb25SZXNldCBIb3N0VW5yZWFjaGFibGUgTmV0d29ya1VucmVhY2hhYmxlIENvbm5lY3Rpb25BYm9ydGVkIE5vdENvbm5lY3RlZCBBZGRySW5Vc2UgQWRkck5vdEF2YWlsYWJsZSBOZXR3b3JrRG93biBCcm9rZW5QaXBlIEFscmVhZHlFeGlzdHMgV291bGRCbG9jayBOb3RBRGlyZWN0b3J5IElzQURpcmVjdG9yeSBEaXJlY3RvcnlOb3RFbXB0eSBSZWFkT25seUZpbGVzeXN0ZW0gRmlsZXN5c3RlbUxvb3AgU3RhbGVOZXR3b3JrRmlsZUhhbmRsZSBJbnZhbGlkSW5wdXQgSW52YWxpZERhdGEgVGltZWRPdXQgV3JpdGVaZXJvIFN0b3JhZ2VGdWxsIE5vdFNlZWthYmxlIFF1b3RhRXhjZWVkZWQgRmlsZVRvb0xhcmdlIFJlc291cmNlQnVzeSBFeGVjdXRhYmxlRmlsZUJ1c3kgRGVhZGxvY2sgQ3Jvc3Nlc0RldmljZXMgVG9vTWFueUxpbmtzIEludmFsaWRGaWxlbmFtZSBBcmd1bWVudExpc3RUb29Mb25nIEludGVycnVwdGVkIFVuc3VwcG9ydGVkIFVuZXhwZWN0ZWRFb2YgT3V0T2ZNZW1vcnkgSW5Qcm9ncmVzcyBUb29NYW55T3BlbkZpbGVzIElucHV0T3V0cHV0RXJyb3IgT3RoZXIgVW5jYXRlZ29yaXplZAAAADcuEAA5LhAAOy4QAAICBwAAAAkAGgAsADwATABfAHEAfgCIAJkApQCwAL4AyQDXAOQA9gAJARgBLwE8AUgBUQFbAWcBcwGBAY4BmwGuAbcBxgHTAeMB9wEDAg8CHQIpAjQCRQJWAlwCEBESEBATEg0OFQwLFRUPDhMmOBkXDAkKEBcODg0UCBsOEBYVCxYNCxMSCxPoKhAA+CoQAAkrEAAbKxAAKysQADsrEABOKxAAYCsQAG0rEAB7KxAAkCsQAJwrEACnKxAAvCsQANErEADgKxAA7isQAAEsEAAnLBAAXywQAHgsEACPLBAAmywQAKQsEACuLBAAviwQANUsEADjLBAA8SwQAP4sEAASLRAAGi0QADUtEABDLRAAUy0QAGktEAB+LRAAiS0QAJ8tEACsLRAAty0QAMotEADcLRAA5y0QAABBsO/AAAvYA///////////AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEA/w8AACQvEAA="), i5 = Uint8Array.from(r5, (e) => e.charCodeAt(0));
})), 
// ../contract-artifacts/dist/freeimg-social-object.wasm
o5 = /* @__PURE__ */ n({ default: () => c5 }), s5, c5, l5 = e((() => {
	s5 = atob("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QYABaiADQcgCakEBEPKCgIAAC0EAIQIgA0EAOgDoASADQqCAgIDAADcCvAIgA0EANgK0AiADIANBkAJqQSBqNgKwAiADIANBkAJqNgK4AiADIAE2AowDIAMgA0GAAWo2AogDIANBsAJqEN+CgIAAIQQgA0GIA2oQ4IKAgAAhBSADIAE2AuACIAMgAygCwAI2AtgCIAMgAykCuAI3A9ACIAMgAykCsAI3A8gCIAMgBCAFIAQgBUkbIgE2AugCIAMgA0GAAWo2AtwCAkAgAUUNAANAIAMgAkEBajYC5AIgA0EIaiADQcgCaiACEN6CgIAAIAMoAggiAUUNASADKAIMIQQgAyADKALcAiACQQJ0aigCACICIAJBEHhzQYD+g3hxQQh2IAJBCHhzNgKwAiABIAQgA0GwAmpBBEGIucCAABDdgoCAACADKALkAiICIAMoAugCSQ0ACwsgA0HwAWpBICADQZACakEgQbi5wIAAEN2CgIAAIAAgAykDiAI3ABggACADKQOAAjcAECAAIAMpA/gBNwAIIAAgAykD8AE3AAAgA0GQA2okgICAgAALuAMBBn8jgICAgABBwABrIgIkgICAgABBACEDAkAgAUFPakFQSQ0AIAJBATsBPCACIAE2AjhBACEDIAJBADYCNCACQQE6ADAgAkEvNgIsIAIgATYCKCACQQA2AiQgAiABNgIgIAIgADYCHCACQS82AhggAkEMaiACQRhqEJiBgIAAAkACQCACKAIUIgFBfWpBfkkNACACKAIQIgQgAUEDdGohBSACKAIMIQYgBCEHAkADQCAHKAIEIgBBZ2pBaEkNASAHKAIAIQECQAJAAkAgAEF/ag4CAQACCyABLwAAQa7cAEYNAwwBCyABLQAAQS5GDQILIAdBCGohBwNAAkAgAS0AACIDQVBqQf8BcUEKSQ0AIANB3wFxQb9/akH/AXFBGkkNACADQVNqQQJJDQAgA0HfAEcNAwsgAUEBaiEBIABBf2oiAA0ACyAHIAVGDQMMAAsLIAIgBDYCHCACIAY2AhggAkEYakEEQQgQy4KAgABBACEDDAILIAJBDGpBBEEIEMuCgIAADAELIAIgBDYCHCACIAY2AhggAkEYakEEQQgQy4KAgABBASEDCyACQcAAaiSAgICAACADC3sCAX8CfiOAgICAAEEQayIEJICAgIAAAkACQCAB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AyAFNgJMIAVBAUcNASAGKAIIQcAARw0BIAYoAgQhBUEAIQIDQAJAIAUgAmotAAAiAUFGakH/AXFB9QFLDQAgAUGZf2pB/wFxQfkBTQ0DCyACQQFqIgJBwABHDQALQQAhBQsgACADKAJMNgIIIAAgAykCRDcCACAAIAU6AAwgA0E4ahDAgoCAACADQThqEMaCgIAAIANBCGoQhICAgAAMBAsgAEF/NgIAIANBxABqEMCCgIAAIANBxABqEMaCgIAACyADQThqEMCCgIAAIANBOGoQxoKAgAALIANBCGoQhICAgAAMAQsgBCADKAIoEMCEgIAAAAsgA0HQAGokgICAgAALegECf0EAIQMCQCABQX9qIAJPDQADQAJAIAAtAAAiAkFQakH/AXFBCkkNACACQd8BcUG/f2pB/wFxQRpJDQACQCACQVNqIgRBDUsNAEEBIAR0QYPAAHENAQsgAkHfAEcNAgsgAEEBaiEAIAFBf2oiAQ0AC0EBIQMLIAMLSAEBf0EAIQICQCABQQJHDQBBASECIAAvAABBsOAARg0AIAAvAABBsOIARg0AIAAvAABBsOQARg0AIAAvAABBsOYARiECCyACC2UBAn9BACECAkAgAUF/akE/Sw0AA0ACQCAALQAAIgNBn39qQf8BcUEaSQ0AIANBUGpB/wFxQQpJDQAgA0FTakECSQ0AIANB3wBHDQILIABBAWohACABQX9qIgENAAtBASECCyACC+hKBQV/An4FfwJ+A38jgICAgABBkANrIgMkgICAgAACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkAgAS0ADA4OAAQBBwYFBAQEBAQEBAQACwJAIAItAABBBUYNACAAQgE3AwAMDgsCQCACQQRqIgRBzKzAgABBC0GwrcCAAEECEJWAgIAARQ0AIABCATcDAAwOCyADQfgCaiAEQf2nwIAAQQcQk4CAgAACQCADKQP4AkIBUg0AIABCATcDAAwOCyADKQOAA0IBUg0CAkAgASgCCA0AIABCATcDAAwOCyABKAIEIgEoAgghBSABKAIEIQEgA0EwaiAEQZmswIAAQQkQm4CAgAACQCADKAIwIgYNACAAQgE3AwAMDgsgAygCNCAFRw0BIAYgASAFEKuFgIAADQEgA0EoaiAEQaKswIAAQQgQm4CAgAACQCADKAIoIgYNACAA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QRRqIgsgEUcNAQwDCwsgAEIBNwMAIANB4AJqEIaAgIAADAILIABCATcDAAwJCwJAAkACQAJAAkACQCAGQQdHDQAgASgAAEHw5KWzB3MgAUEDaigAAEH2wtGrBnNyRQ0BCyAEQZywwIAAQQkQ5YOAgABFDQEgAEIBNwMADAULIAooAgwNAyADQZABaiAEQdWvwIAAQQQQm4CAgAACQCADKAKQAQ0AIABCATcDAAwFCyADKAKUAQ0DIARBl6jAgABBCxDlg4CAAA0DAkAgBEGcsMCAAEEJEOWDgIAAIgENACAAQgE3AwAMBQsCQCABLQAAQQVGDQAgAEIBNwMADAULAkAgAUEEaiIBQdywwIAAQQNBBEEAEJWAgIAARQ0AIABCATcDAAwFCyADQYgBaiABQciwwIAAQQMQm4CAgAACQCADKAKIASIGDQAgAEIBNwMADAULIAMoAowBQQtHDQEgBikAAELhys3roqaNmy2FIAZBA2opAABCreTUsdPl2bHtAIWEQgBSDQECQCABEKaAgIAARQ0AIABCATcDAAwFCyADQYABaiABQdCwwIAAQQoQm4CAgAACQCADKAKAASIBDQAgAEIBNwMADAULAkACQCABIAMoAoQBIgZBwJoMEKeAgIAARQ0AIAZBA3FBAUcNAQsgAEIBNwMADAULIANB+ABqIAEgBhCogICAAAJAIAMoAnhBAUcNACADKAJ8QRBLDQELIABCATcDAAwECyADQfgCaiAEQc2owIAAQQgQk4CAgAAgAygC+AINAQJAIAMpA4ADIghCAFINACAAQgE3AwAMBAsCQCAHIAVBkKfAgABBFCACEKSAgIAARQ0AIABCATcDAAwECyAAQgA3AwAgACAINwMIIANB1AJqEMCCgIAAIANB1AJqEMaCgIAAIAMoArgCQX9GDQsgA0G4AmoQhoCAgAAMCwsgAEIBNwMADAILIABCATcDAAwBCyAAQgE3AwALIANB1AJqEMCCgIAAIANB1AJqEMaCgIAAIAMoArgCQX9GDQcgA0G4AmoQhoCAgAAMBwsgAEIBNwMADAYLIABCATcDAAwFCyADQeACaiADQbgCahC8goCAACADKALkAiADKALoAhCNgICAACADQeACahCMgYCAAAJAIAMoAugCIAMoAsACRw0AIANBwABqIARBq6jAgABBChCbgICAACADKAJAIgFFDQACQAJAAkAgAygCREF6ag4DAQMAAwsgASkAAEL13LHLto7dsuQAUg0CDAELIAEoAABB8OqJ4wZzIAFBBGovAABB6cYBc3INAQsgA0E4aiAEQbWowIAAQQYQm4CAgAAgAygCOCIBRQ0AAkACQAJAIAMoAjxBemoOAgABAwsgASgAAEHhxtHLBnMgAUEEai8AAEH2ygFzckUNAQwCCyABKAAAQeTKsasGcyABQQNqKAAAQeXolaMGc3INAQsgA0H4AmogBEG7qMCAAEEJEJOAgIAAIAMoAvgCDQAgAykDgAMhCCADQfgCaiAEQcSowIAAQQkQk4CAgAAgAygC+AINACADKQOAAyAIVA0AIANB+AJqIARBzajAgABBCBCTgICAACADKAL4Ag0AIAMpA4ADIghQDQAgByAFQYKnwIAAQQ4gAhCkgICAAA0AIABCADcDACAAIAg3AwggA0HgAmoQwIKAgAAgA0HgAmoQxoKAgAAgA0G4AmoQwIKAgAAgA0G4AmoQxoKAgAAgA0HUAmoQwIKAgAAgA0HUAmoQxoKAgAAMBQsgAEIBNwMAIANB4AJqEMCCgIAAIANB4AJqEMaCgIAACyADQbgCahDAgoCAACADQbgCahDGgoCAAAsgA0HUAmoQwIKAgAAgA0HUAmoQxoKAgAAMAgsCQCAEQaqtwIAAQQYQ5YOAgABFDQAgBEGqrcCAAEEGEJ2AgIAARQ0AIABCATcDAAwBCyADQfgCaiAEQbClwIAAQQsQk4CAgAACQCADKAL4AkUNACAAQgE3AwAMAQsgAykDgAMhCAJAIARBvazAgABBBxDlg4CAACIGDQAgAEIBNwMADAELAkAgBi0AAEEERg0AIABCATcDAAwBCwJAAkACQAJAIAYoAgwiB0EQSw0AQQAhCiADQQA2ArQCIANCgICAgMAANwKsAgJAIAcNAEEEIQYMAwsgBigCCCIMIAdBGGxqIQ0gA0H4AmpBBHIhDgNAAkAgDC0AAEEFRg0AIABCATcDAAwFCwJAIAxBBGoiC0HIrcCAAEECQQRBABCVgICAAEUNACAAQgE3AwAMBQsgA0EQaiALQcCtwIAAQQMQm4CAgAACQCADKAIQIgoNACAAQgE3AwAMBQsCQAJAIAMoAhRBwABHDQAgDEEYaiEMQQAhBgNAAkAgCiAGai0AACIHQUZqQf8BcUH1AUsNACAHQZl/akH/AXFB+QFNDQILIAZBAWoiBkHAAEYNAgwACwsgAEIBNwMADAULIANBCGogC0HDrcCAAEEFEJuAgIAAAkAgAygCCCILDQAgAEIBNwMADAULAkACQCADKAIMQYABRw0AQQAhBgNAAkAgCyAGai0AACIHQUZqQf8BcUH1AUsNACAHQZl/akH/AXFB+QFNDQILIAZBAWoiBkGAAUYNAgwACwsgAEIBNwMADAULIANBADYC3AIgA0EANgLUAiADQbgCakG7pcCAAEEIEKmAgIAAIA4gASAFEKGAgIAAIANBAzoA+AIgA0HgAmogA0HUAmogA0G4AmogA0H4AmoQ64OAgAACQCADLQDgAkH/AUYNACADQeACahCEgICAAAsgA0G4AmpB2K3AgABBBhCpgICAACAOIApBwAAQoYCAgAAgA0EDOgD4AiADQeACaiADQdQCaiADQbgCaiADQfgCahDrg4CAAAJAIAMtAOACQf8BRg0AIANB4AJqEISAgIAACyADQbgCakHercCAAEEFEKmAgIAAIANB+AJqIAgQvYOAgAAgA0HgAmogA0HUAmogA0G4AmogA0H4AmoQ64OAgAACQCADLQDgAkH/AUYNACADQeACahCEgICAAAsgDiADKALcAjYCCCAOIAMpAtQCNwIAIANBBToA+AICQCABIAVB463AgABBGSADQfgCaiALEKqAgIAARQ0AIABCATcDACADQfgCahCEgICAAAwFCyADQfgCahCEgICAACADQfgCaiAKQcAAEKGAgIAAAkAgAygCtAIiBiADKAKsAkcNACADQawCahDDgoCAAAsgAygCsAIgBkEMbGoiByADKAKAAzYCCCAHIAMpAvgCNwIAIAMgBkEBaiIKNgK0AiAMIA1GDQIMAAsLIABCATcDAAwDCyADKAKwAiEGCwJAIAYgChCfgICAAEUNACAAQgE3AwAMAQsgAyAEQcSswIAAQQYQm4CAgAACQCADKAIAIgpFDQAgAygCBCEGIAMgCjYC4AIgAyAGNgLkAiAGQcAARw0AQQAhBgNAAkAgCiAGai0AACIHQUZqQf8BcUH1AUsNACAHQZl/akH/AXFB+gFJDQILIAZBAWoiBkHAAEcNAAsCQAJAIAVBwABHDQAgCiABQcAAEKuFgIAARQ0BCyADIAMoArACIgE2AvgCIAMgASAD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2NWTB0cNAwsgA0HAAGogBEHYtsCAAEEFEKCAgIAAIAMoAkBBAUYNAgJAIAMoAkQiBkUNACADKAJIIgdBX2pBYEkNAyAGIAcQnoCAgABFDQMLIANBwABqIARB3bbAgABBBhCggICAACADKAJADQIgAygCREUNASADKAJIQYAESw0CDAELIARB47bAgABBBhDlg4CAAA0BIANBwABqIARB2LbAgABBBRCggICAACADKAJAQQFGDQECQCADKAJEIgZFDQAgAygCSCIHQV9qQWBJDQIgBiAHEJ6AgIAARQ0CCyADQcAAaiAEQd22wIAAQQYQoICAgAAgAygCQA0BIAMoAkRFDQAgAygCSEGABEsNAQsCQCAEQdi2wIAAQQUQ5YOAgABFDQAgBEHYtsCAAEEFQYS3wIAAEL6BgIAAELuDgIAARQ0BCwJAIARB3bbAgABBBhDlg4CAAEUNACAEQd22wIAAQQZBlLfAgAAQvoGAgAAQu4OAgABFDQELAkAgBEHjtsCAAEEGEOWDgIAARQ0AIARB47bAgABBBkGkt8CAABC+gYCAABC7g4CAAEUNAQsgA0HAAGogBEG7qMCAAEEJEJOAgIAAIAMoAkANACADQcAAaiAEQc2owIAAQQgQk4CAgAAgAygCQA0AIAMpA0giCVANACACIAQgBUHAAEG0t8CAAEEbEK6AgIAADQAgA0GCgICAADYCTCADQYKAgIAANgJEIAMgA0EoajYCSCADIANBIGo2AkAgA0EwakGLgMCAACADQcAAahCjgICAACAAIAIQuoCAgAAgACAJNwMYIAAgAykDMDcDICAAIAMoAjg2AigMAQsgAEF/NgIgCyADQdAAaiSAgICAAAveCQMFfwJ+AX8jgICAgABB8ABrIgMkgICAgAACQAJAIAItAABBBUYNACAAQX82AiAMAQsCQCACQQRqIgRB1LfAgABBC0G8r8CAAEEBEJWAgIAARQ0AIABBfzYCIAwBCyADQShqIARBz7fAgABBAxCbgICAAAJAIAMoAigiBQ0AIABBfzYCIAwBCwJAIAEoAggiBg0AIABBfzYCIAwBCwJAAkACQAJAIAMoAiwiByABKAIEIgEoAghHDQAgBSABKAIEIAcQq4WAgAANACADQSBqIARBkK7AgABBBRCbgICAAAJAIAMoAiAiBQ0AIABBfzYCIAwFCwJAIAZBAUcNACAAQX82AiAMBQsgAygCJCIGIAEoAhRHDQAgBSABKAIQIAYQq4WAgAANACADQRhqIARBiqjAgABBCBCbgICAAAJAIAMoAhgiBw0AIABBfzYCIAwFCyADKAIcIQUgAyAHNgI0IAMgBTYCOAJAAkAgBUHAAEcNAEEAIQUDQAJAIAcgBWotAAAiBkFGakH/AXFB9QFLDQAgBkGZf2pB/wFxQfkBTQ0CCyAFQQFqIgVBwABGDQIMAAsLIABBfzYCIAwFCyADQeAAaiAHEJCAgIAAIAMoAmggASgCFCIFRw0BIAMoAmQgASgCECAFEKuFgIAADQEgA0HgAGoQxYOAgAAgA0HgAGoQ+IOAgAAgA0EQaiAEQYSowIAAQQYQm4CAgAACQCADKAIQIgENACAAQX82AiAMBQsgAygCFCEFIAMgATYCPCADIAU2AkACQCABIAVBwAAQl4CAgAANACAAQX82AiAMBQsgA0EIaiAEQZKowIAAQQUQm4CAgAACQCADKAIIDQAgAEF/NgIgDAULAkAgAygCDEGBAkkNACAAQX82AiAMBQsgA0HgAGogBEGiqMCAAEEEEJyAgIAAAkAgAygCYCIBQX9HDQAgAEF/NgIgDAULIAMgAykCZCIINwJIIAMgATYCRCAIQiCIIgmnIQYgCKchCgJAIAlQDQAgBkEMbCEFIApBCGohAQNAIAFBfGooAgAgASgCABCegICAAEUNBSABQQxqIQEgBUF0aiIFDQALCyAKIAYQn4CAgAANAyAEQbCvwIAAQQkQ5YOAgABFDQIgBEGwr8CAAEEJEJ2AgIAARQ0CDAMLIABBfzYCIAwDCyADQeAAahDFg4CAACADQeAAahD4g4CAACAAQX82AiAMAgsgA0HgAGogBEG7qMCAAEEJEJOAgIAAIAMoAmANACADQeAAaiAEQdyuwIAAQQwQk4CAgAAgAygCYA0AIAMpA2hQDQAgBEHmqcCAAEEHEOWDgIAAIgFFDQAgAS0AAEEBRw0AIANB4ABqIARBzajAgABBCBCTgICAACADKAJgDQAgAykDaCIIUA0AIAIgBCAHQcAAQay4wIAAQRsQroCAgAANACADQYKAgIAANgJsIANBgoCAgAA2AmQgAyADQTxqNgJoIAMgA0E0ajYCYCADQdAAakGLgMCAACADQeAAahCjgICAACAAIAIQuoCAgAAgACAINwMYIAAgAykDUDcDICAAIAMoAlg2AiggA0HEAGoQwIKAgAAgA0HEAGoQxoKAgAAMAQsgAEF/NgIgIANBxABqEMCCgIAAIANBxABqEMaCgIAACyADQfAAaiSAgICAAAuJAQIBfwJ+I4CAgIAAQRBrIgIkgICAgAACQAJAIAFBw7HAgABBBRDlg4CAACIBDQBCASEDDAELIAIgARC3g4CAAEIBIQMgAikDAEIBUg0AIAIpAwgiBEL/////////D3xC/v///////x9WDQAgACAENwMIQgAhAwsgACADNwMAIAJBEGokgICAgAALVwEBfyOAgICAAEEwayIDJICAgIAAIANBCGogASACEJGAgIAAIANBgYCAgAA2AiwgAyADQQhqNgIoIABBuKbAgAAgA0EoahDIhICAACADQTBqJICAgIAAC4MBAQF/AkACQAJAAkACQAJAIAEtAAAiAg4GBQABAgMEBQsgACABLQABOgABDAQLIAAgASkDEDcDECAAIAEpAwg3AwgMAwsgAEEEaiABQQRqEMyEgIAADAILIABBBGogAUEEahCdgYCAAAwBCyAAQQRqIAFBBGoQtYGAgAALIAAgAjoAAAueAgECfyOAgICAAEEwayIDJICAgIAAAkACQAJAIAEvAZIDIgRBBEsNACADQRBqIAEgAhC8gICAAAJAAkACQAJAIAMoAhAOAwABAwELIANBFGohAQJAIAMoAiAvAZIDIAMoAigvAZIDakEBakEMSQ0AIAFBBSAEaxC9gICAAAwECyADQQhqIAEQvoCAgAAgACADKQMINwIEDAELIANBFGohAQJAIAMoAiAvAZIDIAMoAigvAZIDakEBakEMSQ0AIAFBBSAEaxC/gICAAAwDCyADIAEQvoCAgAAgACADKQMANwIEC0EAIQEMAwsgBEUNAQtBACEBIABBADYCBAwBCyAAIAMpAhQ3AgRBASEBCyAAIAE2AgAgA0EwaiSAgICAAAviAQEDfwJAIAEoAogCIgMNACAAIAI2AgggACABNgIEIABBAjYCAA8LIAJBAWohBAJAAkAgAS8BkAMiBQ0AIAMvAZIDRQ0BIAAgAjYCHCAAIAI2AhQgACABNgIQIABBADYCDCAAIAQ2AgggACADNgIEIABBATYCACAAIAMoApwDNgIYDwsgACACNgIcIAAgATYCGCAAIAI2AhQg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IAMgBDYCKCADQRhqIAIQuoKAgAACQAJAAkACQAJAIAMoAhxFDQAgA0EQaiACELqCgIAAIANB0ABqIANBKGogAygCECADKAIUEK2AgIAAIAMtAFAiBEH/AUcNASAAQQM2AgAMBAsgA0HQAGpBAUEAEOSAgIAAIANBOGpBIEEAQQFBARDZgoCAACADKAI8IQUgAygCOEEBRg0BIAMoAkAiBCADKQBQNwAAIAQgAykAWDcACCAEIAMpAGA3ABAgBCADKQBoNwAYIAMgBDYCPCADIAU2AjggA0EgNgJAIABBBGogA0E4ahC7goCAACAAQX82AgAMAwsgAyADLQBTOgA7IAMgAy8AUTsAOSADIAMpA1g3A0AgAyADKQNgNwNIIAMgAygCVDYCPCADIAQ6ADggA0E4ahDYgICAACADQQhqIAIQuoKAgAAgA0HQAGogAygCCCADKAIMEOSAgIAAIANBOGpBIEEAQQFBARDZgoCAACADKAI8IQUgAygCOEEBRg0BIAMoAkAiBCADKQBQNwAAIAQgAykAWDcACCAEIAMpAGA3ABAgBCADKQBoNwAYIAMgBDYCPCADIAU2AjggA0EgNgJAIABBBGogA0E4ahC7goCAACAAQX82AgAgA0EoahDAgoCAACADQShqEMaCgIAADAMLIAUgAygCQBDAhICAAAALIAUgAygCQBDAhICAAAALIANBKGoQwIKAgAAgA0EoahDGgoCAAAsgAhDXgICAACABENeAgIAAIANB8ABqJICAgIAACw4AIAAgASACEK6BgIAACwwAIAAgARCvgYCAAAsOACAAIAEgAhCsgYCAAAsOACAAIAEgAhCtgYCAAAuoAQEBfyOAgICAAEHAAGsiAiSAgICAACACQQxqIAEQgYSAgAAgACACQQxqEPCAgIAAAkAgAC0AAEH/AUYNACACIAApAxA3AzggAiAAKQMINwMwIAIgACkDADcDKCACQQxqEPGAgIAAIgFFDQAgAEH/AToAACAAIAE2AgQgAkEoahDygICAAAsgAkEMahDFg4CAACACQQxqEPiDgIAAIAJBwABqJICAgIAAC98OAgd/AX4jgICAgABBsAFrIgIkgICAgAACQAJAAkAgASgCFCIDIAEoAhAiBE8NACABQQxqIQUgASgCDCEGA0AgBiADai0AACIHQXdqIghBF0sNAkEBIAh0QZOAgARxRQ0CIAEgA0EBaiIDNgIUIAQgA0cNAAsLIAJBBTYCeCACQSBqIAFBDGoQtIOAgAAgAkH4AGogAigCICACKAIkELCDgIAAIQMgAEH/AToAACAAIAM2AgQMAQsCQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQCAHQeUASg0AIAdBIkYNBSAHQS1GDQQgB0HbAEcNASABIAEtABhBf2oiCDoAGCAIQf8BcQ0GIAJBGDYCeCACQRBqIAUQtIOAgAAgAkH4AGogAigCECACKAIUELCDgIAAIQMgAEH/AToAACAAIAM2AgQMEAsCQCAHQfMASg0AIAdB5gBGDQMgB0HuAEcNASABIANBAWo2AhQgAUHQw8CAAEEDEPaAgIAAIgNFDQkgAEH/AToAACAAIAM2AgQMEAsgB0H0AEYNASAHQfsARg0GCyAHQVBqQf8BcUEKSQ0GIAJBCjYCeCACQQhqIAUQtIOAgAAgAkH4AGogAigCCCACKAIMELCDgIAAIAEQpYGAgAAhAyAAQf8BOgAAIAAgAzYCBAwOCyABIANBAWo2AhQCQCABQdPDwIAAQQMQ9oCAgAAiA0UNACAAQf8BOgAAIAAgAzYCBAwOCyACQYECOwEoDAkLIAEgA0EBajYCFAJAIAFB1sPAgABBBBD2gICAACIDRQ0AIABB/wE6AAAgACADNgIEDA0LIAJBATsBKAwICyABIANBAWo2AhQgAkHAAGogAUEAEPeAgIAAIAIpA0BCf1ENCiACQShqIAJBwABqEP+DgIAADAYLIAFBADYCCCABIANBAWo2AhQgAkHgAGogBSABELaDgIAAIAIoAmQhCCACKAJgIgdBAkYNCCACKAJoIQMCQAJAIAdBAUcNACACQfgAaiADQQBBAUEBENmCgIAAIAIoAnwhBiACKAJ4QQFHDQEgBiACKAKAARDAhICAAAALIAJB+ABqIANBAEEBQQEQ2YKAgAAgAigCfCEGIAIoAnhBAUYNBQsgAigCgAEhBwJAIANFDQAgA0UNACAHIAggA/wKAAALIAIgAzYCNCACIAc2AjAgAiAGNgIsIAJBAzoAKAwFC0EBIQQgASADQQFqNgIUIAJBAToAZCACIAE2AmAgAkEANgKAASACQoCAgICAATcCeCACQZgBaiACQeAAahD4gICAAAJAAkACQCACLQCYASIIQf4BRg0AIAJBmAFqQQFyIQcDQCAIQf8BcUH/AUYNAgJAIAIoAoABIgYgAigCeEcNACACQfgAahDtg4CAAAsgAigCfCAGQRhsaiIDIAcpAAA3AAEgAyAIOgAAIAMgBykACDcACSADIAcpAA83ABAgAiAGQQFqNgKAASACQZgBaiACQeAAahD4gICAACACLQCYASIIQf4BRw0ACwsgAigCnAEhAyACQfgAahDEg4CAACACQfgAahD3g4CAAEH/ASEHDAELQQQhB0EAIQQgAikCfCEJIAIoAnghAwsgASABLQAYQQFqOgAYIAIgARD5gICAACIINgKQASACIAk3A4ABIAIgAzYCfCACIAc6AHgCQCAEDQACQCAIDQAgAiACKQOIATcDOCACIAIpA4ABNwMwIAIgAikDeDcDKAwGCyACQf8BOgAoIAIgCDYCLCACQfgAahDygICAAAwFCyACQf8BOgAoIAIgAzYCLCAIRQ0EIAJBkAFqEPOAgIAADAQLIAEgAS0AGEF/aiIIOgAYIAhB/wFxRQ0FIAEgA0EBajYCFCACQeAAaiABQQEQy4GAgAAgASABLQAYQQFqOgAYIAIgARD6gICAACIDNgKQASACIAIpA3A3A4gBIAIgAikDaDcDgAEgAiACKQNgIgk3A3gCQCAJp0H/AXFB/wFGDQACQCADDQAgAiACKQNwNwM4IAIgAikDaDcDMCACIAIpA2A3AygMBQsgAkH/AToAKCACIAM2AiwgAkH4AGoQ8oCAgAAMBAsgAiACKAJ8NgIsIAJB/wE6ACggA0UNAyACQZABahDzgICAAAwDCyACQdAAaiABQQEQ94CAgAACQCACKQNQQn9SDQAgACACKAJYNgIEIABB/wE6AAAMCAsgAkEoaiACQdAAahD/g4CAAAwCCyACQQA6ACgMAgsgBiACKAKAARDAhICAAAALIAItAChB/wFHDQAgAigCLCABEKWBgIAAIQMgAEH/AToAACAAIAM2AgQMBAsgACACKQM4NwMQIAAgAikDMDcDCCAAIAIpAyg3AwAMAwsgAkEYNgJ4IAJBGGogBRC0g4CAACACQfgAaiACKAIYIAIoAhwQsIOAgAAhAyAAQf8BOgAAIAAgAzYCBAwCCyAAQf8BOgAAIAAgCDYCBAwBCyAAIAIoAkg2AgQgAEH/AToAAAsgAkGwAWokgICAgAALrgEBB38jgICAgABBIGsiASSAgICAAEEAIQICQCAAKAIUIgMgACgCECIETw0AIABBDGohBSAAKAIMIQYCQANAIAYgA2otAABBd2oiB0EXSw0BQQEgB3RBk4CABHFFDQEgACADQQFqIgM2AhQgBCADRw0ADAILCyABQRY2AhQgAUEIaiAFELSDgIAAIAFBFGogASgCCCABKAIMELCDgIAAIQILIAFBIGokgICAgAAgAgtSAAJAAkACQAJAIAAtAAAOBQEBAQIDAAsgAEEEahDxg4CAAAsPCyAAQQRqIgAQxYOAgAAgABD4g4CAAA8LIABBBGoiABDEg4CAACAAEPeDgIAAC1gBAX8CQAJAAkAgACgCACIAKAIADgIAAQILIAAoAggiAUUNASAAKAIEIAFBARDVgYCAAAwBCyAALQAEQQNHDQAgAEEIahCihYCAAAsgAEEUQQQQ1YGAgAALgwQBCH8jgICAgABBMGsiAiSAgICAAAJAAkACQCABKAIAIgMoAhQiBCADKAIQIgVPDQAgA0EMaiEGIAMoAgwhBwNAIAcgBGotAAAiCEF3aiIJQRdLDQJBASAJdEGTgIAEcUUNAiADIARBAWoiBDYCFCAFIARHDQALCyACQQI2AiQgAkEYaiADQQxqELSDgIAAIAAgAkEkaiACKAIYIAIoAhwQsIOAgAA2AgRBASEJDAELAkAgCEHdAEcNAEEAIQkgAEEAOgABDAELAkACQAJAIAEtAAQNACAIQSxHDQFBASEJIAMgBEEBaiIENgIUAkAgBCAFTw0AA0AgByAEai0AACIBQXdqIghBF0sNBEEBIAh0QZOAgARxRQ0EIAMgBEEBaiIENgIUIAUgBEcNAAsLIAJBBTYCJCACIAYQtIOAgAAgACACQSRqIAIoAgAgAigCBBCwg4CAADYCBAwDCyAAQQE6AAFBACEJIAFBADoABAwCCyACQQc2AiQgAkEQaiAGELSDgIAAIAAgAkEkaiACKAIQIAIoAhQQsIOAgAA2AgRBASEJDAELAkAgAUHdAEcNACACQRU2AiQgAkEIaiAGELSDgIAAIAAgAkEkaiACKAIIIAIoAgwQsIOAgAA2AgRBASEJDAELIABBAToAAUEAIQkLIAAgCToAACACQTBqJICAgIAAC4EFAQh/I4CAgIAAQcAAayICJICAgIAAAkACQAJAAkAgASgCACIDKAIUIgQgAygCECIFTw0AIANBDGohBiADKAIMIQcDQCAHIARqLQAAIghBd2oiCUEXSw0CQQEgCXRBk4CABHFFDQIgAyAEQQFqIgQ2AhQgBSAERw0ACwsgAkEDNgI0IAJBKGogA0EMahC0g4CAACAAIAJBNGogAigCKCACKAIsELCDgIAANgIEDAELAkAgCEH9AEcNAEEAIQkgAEEAOgABDAILAkACQCABLQAEDQAgCEEsRw0BQQEhCSADIARBAWoiBDYCFAJAIAQgBU8NAANAAkACQAJAAkACQCAHIARqLQAAIghBDEoNACAIQXdqQQJPDQEMBAsCQCAIQWBqDgMEAQIACyAIQQ1GDQMgCEH9AEYNAgsgAkERNgI0IAJBCGogBhC0g4CAACAAIAJBNGogAigCCCACKAIMELCDgIAANgIEDAcLIABBAToAAUEAIQkMBwsgAkEVNgI0IAJBGGogBhC0g4CAACAAIAJBNGogAigCGCACKAIcELCDgIAANgIEDAULIAMgBEEBaiIENgIUIAUgBEcNAAsLIAJBBTYCNCACQRBqIAYQtIOAgAAgACACQTRqIAIoAhAgAigCFBCwg4CAADYCBAwDC0EAIQkgAUEAOgAEAkAgCEEiRg0AIAJBETYCNCACIAYQtIOAgAAgACACQTRqIAIoAgAgAigCBBCwg4CAADYCBAwCCyAAQQE6AAEMAgsgAkEINgI0IAJBIGogBhC0g4CAACAAIAJBNGogAigCICACKAIkELCDgIAANgIEC0EBIQkLIAAgCToAACACQcAAaiSAgICAAAvqAQEHfyOAgICAAEEgayIDJICAgIAAQQAhBAJAIAJFDQAgACgCFCIFIAAoAhAiBiAFIAZLGyEHIABBDGohCCAAKAIMIQkCQANAIAcgBUYNASAAIAVBAWoiBjYCFAJAIAkgBWotAAAgAS0AAEcNACABQQFqIQEgBiEFIAJBf2oiAkUNAwwBCwsgA0EJNgIUIANBCGogCBC1g4CAACADQRRqIAMoAgggAygCDBCwg4CAACEEDAELIANBBTYCFCADIAgQtYOAgAAgA0EUaiADKAIAIAMoAgQQsIOAgAAhBAsgA0EgaiSAgICAACAEC60EAgZ/AX4jgICAgABBMGsiAySAgICAAAJAAkACQCABKAIUIgQgASgCECIFTw0AIAEgBEEBaiIGNgIUIAFBDGohBwJAIAEoAgwiCCAEai0AACIEQTBHDQACQAJAIAYgBU8NACAIIAZqLQAAQVBqQf8BcUEKSQ0BCyAAIAEgAkIAEP+AgIAADAQLIANBDTYCICADQQhqIAcQtIOAgAAgA0EgaiADKAIIIAMoAgwQsIOAgAAhBiAAQn83AwAgACAGNgIIDAMLAkAgBEFPakH/AXFBCUkNACADQQ02AiAgA0EQaiAHELWDgIAAIANBIGogAygCECADKAIUELCDgIAAIQYgAEJ/NwMAIAAgBjYCCAwDCyAEQVBqrUL/AYMhCQJAIAYgBU8NAANAIAggBmotAABBUGoiBEH/AXEiB0EKTw0BAkAgCUKZs+bMmbPmzBlUDQAgCUKZs+bMmbPmzBlSDQQgB0EFSw0ECyABIAZBAWoiBjYCFCAJQgp+IAStQv8Bg3whCSAFIAZHDQALCyAAIAEgAiAJEP+AgIAADAILIANBBTYCICADQRhqIAFBDGoQtYOAgAAgA0EgaiADKAIYIAMoAhwQsIOAgAAhBiAAQn83AwAgACAGNgIIDAELIANBIGogASACIAkQhIGAgAACQAJAIAMoAiBBAUcNACAAIAMoAiQ2AghCfyEJDAELIAAgAysDKDkDCEIAIQkLIAAgCTcDAAsgA0EwaiSAgICAAAu1AQEBfyOAgICAAEEgayICJICAgIAAIAJBCGogARD0gICAAAJAAkAgAi0ACEEBRw0AIAAgAigCDDYCBCAAQf4BOgAADAELAkAgAi0ACQ0AIABB/wE6AAAMAQsgAkEIaiABKAIAEPCAgIAAAkAgAi0ACEH/AUYNACAAIAIpAxg3AxAgACACKQMQNwMIIAAgAikDCDcDAAwBCyAAIAIoAgw2AgQgAEH+AToAAAsgAkEgaiSAgICAAAvNAwEHfyOAgICAAEEwayIBJICAgIAAAkACQCAAKAIUIgIgACgCECIDTw0AIABBDGohBCAAKAIMIQUDQAJAAkACQAJAAkAgBSACai0AACIGQQxKDQAgBkF3akECSQ0EDAELAkAgBkEfSg0AIAZBDUcNAQwECyAGQSBGDQMgBkHdAEYNASAGQSxGDQILIAFBFjYCJCABIAQQtIOAgAAgAUEkaiABKAIAIAEoAgQQsIOAgAAhAgwFCyAAIAJBAWo2AhRBACECDAQLIAAgAkEBaiICNgIUAkAgAiADTw0AAkADQCAFIAJqLQAAIgdBd2oiBkEXSw0BQQEgBnRBk4CABHFFDQEgACACQQFqIgI2AhQgAyACRw0ADAILCyAHQd0ARw0AIAFBFTYCJCABQRhqIAQQtIOAgAAgAUEkaiABKAIYIAEoAhwQsIOAgAAhAgwECyABQRY2AiQgAUEQaiAEELSDgIAAIAFBJGogASgCECABKAIUELCDgIAAIQIMAwsgACACQQFqIgI2AhQgAyACRw0ACwsgAUECNgIkIAFBCGogAEEMahC0g4CAACABQSRqIAEoAgggASgCDBCwg4CAACECCyABQTBqJICAgIAAIAILyAIBBn8jgICAgABBMGsiASSAgICAAAJAAkAgACgCFCICIAAoAhAiA08NACAAQQxqIQQgACgCDCEFA0ACQAJAAkACQAJAIAUgAmotAAAiBkEMSg0AIAZBd2pBAkkNBAwBCwJAIAZBH0oNACAGQQ1HDQEMBAsgBkEgRg0DIAZB/QBGDQEgBkEsRg0CCyABQRY2AiQgAUEIaiAEELSDgIAAIAFBJGogASgCCCABKAIMELCDgIAAIQIMBQsgACACQQFqNgIUQQAhAgwECyABQRU2AiQgAUEYaiAEELSDgIAAIAFBJGogASgCGCABKAIcELCDgIAAIQIMAwsgACACQQFqIgI2AhQgAyACRw0ACwsgAUEDNgIkIAFBEGogAEEMahC0g4CAACABQSRqIAEoAhAgASgCFBCwg4CAACECCyABQTBqJICAgIAAIAILpwEBAX8jgICAgABBEGsiAiSAgICAACACQQRqIAEQ9YCAgAACQAJAIAItAARBAUcNACAAIAIoAgg2AgQgAEF+NgIADAELAkAgAi0ABQ0AIABBfzYCAAwBCyACQQRqIAEoAgAQzIGAgAACQCACKAIEQX9GDQAgACACKAIMNgIIIAAgAikCBDcCAAwBCyAAIAIoAgg2AgQgAEF+NgIACyACQRBqJICAgIAAC6cBAQF/I4CAgIAAQRBrIgIkgICAgAAgAkEEaiABEPWAgIAAAkACQCACLQAEQQFHDQAgACACKAIINgIEIABBfjYCAAwBCwJAIAItAAUNACAAQX82AgAMAQsgAkEEaiABKAIAEM2BgIAAAkAgAigCBEF/Rg0AIAAgAigCDDYCCCAAIAIpAgQ3AgAMAQsgACACKAIINgIEIABBfjYCAAsgAkEQaiSAgICAAAszAQF/AkAgASgCACICEP6AgIAAIgFFDQAgAEH/AToAACAAIAE2AgQPCyAAIAIQ8ICAgAAL9AEBB38jgICAgABBIGsiASSAgICAAAJAAkACQCAAKAIUIgIgACgCECIDTw0AIABBDGohBCAAKAIMIQUDQCAFIAJqLQAAIgZBd2oiB0EXSw0CQQEgB3RBk4CABHFFDQIgACACQQFqIgI2AhQgAyACRw0ACwsgAUEDNgIUIAFBCGogAEEMahC0g4CAACABQRRqIAEoAgggASgCDBCwg4CAACECDAELAkAgBkE6Rw0AIAAgAkEBajYCFEEAIQIMAQsgAUEGNgIUIAEgBBC0g4CAACABQRRqIAEoAgAgASgCBBCwg4CAACECCyABQSBqJICAgIAAIAILlwICAn8CfiOAgICAAEEQayIEJICAgIAAAkACQAJAAkACQAJAAkACQCABKAIUIgUgASgCEE8NACABKAIMIAVqLQAAIgVBLkYNASAFQcUARg0CIAVB5QBGDQILIAJFDQJCASEGDAULIAQgASACIANBABCAgYCAACAEKAIADQIMAwsgBCABIAIgA0EAEIGBgIAAIAQoAgBFDQIgACAEKAIENgIIIABCfzcDAAwEC0IAIQYCQEIAIAN9IgdCAFkNAEICIQYgByEDDAMLIAO6vUKAgICAgICAgIB/hCEDDAILIAAgBCgCBDYCCCAAQn83AwAMAgsgBCkDCCEDQgAhBgsgACADNwMIIAAgBjcDAAsgBEEQaiSAgICAAAuuAwELfyOAgICAAEEgayIFJICAgIAAIAEgASgCFCIGQQFqIgc2AhQCQAJAIAcgASgCECIITw0AIAZBAmohCSABQQxqIQogASgCDCAHaiELIAZBf3MgCGohDEEAIQYCQAJAA0ACQCALIAZqLQAAIg1BUGoiDkH/AXEiD0EKSQ0AAkAgBg0AIAVBDTYCFCAFIAoQtIOAgAAgBUEUaiAFKAIAIAUoAgQQsIOAgAAhBiAAQQE2AgAgACAGNgIEDAYLIAQgBmshBiANQSByQeUARw0DIAAgASACIAMgBhCBgYCAAAwFCwJAIANCmLPmzJmz5swZWA0AIANCmbPmzJmz5swZUg0CIA9BBUsNAgsgASAJIAZqNgIUIANCCn4gDq1C/wGDfCEDIAwgBkEBaiIGRw0ACyAHIARqIAhrIQYMAQsgACABIAIgAyAEIAZrEIKBgIAADAILIAAgASACIAMgBhCDgYCAAAwBCyAFQQU2AhQgBUEIaiABQQxqELSDgIAAIAVBFGogBSgCCCAFKAIMELCDgIAAIQYgAEEBNgIAIAAgBjYCBAsgBUEgaiSAgICAAAv4AwEHfyOAgICAAEEgayIFJICAgIAAQQEhBiABIAEoAhQiB0EBaiIINgIUAkAgCCABKAIQIglPDQBBASEGAkACQCABKAIMIAhqLQAAQVVqDgMBAgACC0EAIQYLIAEgB0ECaiIINgIUCwJAAkACQCAIIAlPDQAgASAIQQFqIgc2AhQCQCABKAIMIgogCGotAABBUGpB/wFxIghBCkkNACAFQQ02AhQgBSABQQxqELWDgIAAIAVBFGogBSgCACAFKAIEELCDgIAAIQcgAEEBNgIAIAAgBzYCBAwDCyAHIAlPDQEDQCAKIAdqLQAAQVBqQf8BcSILQQpPDQIgASAHQQFqIgc2AhQCQAJAIAhBy5mz5gBMDQAgCEHMmbPmAEcNASALQQdLDQELIAhBCmwgC2ohCCAJIAdHDQEMAwsLIAAgASACIANQIAYQhYGAgAAMAgsgBUEFNgIUIAVBCGogAUEMahC1g4CAACAFQRRqIAUoAgggBSgCDBCwg4CAACEHIABBATYCACAAIAc2AgQMAQsCQAJAIAYNACAEIAhrIgdBH3VBgICAgHhzIAcgBCAISCAHQQBIcxshBwwBCyAEIAhqIgdBH3VBgICAgHhzIAcgCEEASCAHIARIcxshBwsgACABIAIgAyAHEIOBgIAACyAFQSBqJICAgIAAC38BBH8CQAJAIAEoAhQiBSABKAIQIgZPDQAgASgCDCEHAkADQCAHIAVqLQAAIghBUGpB/wFxQQlLDQEgASAFQQFqIgU2AhQgBiAFRw0ADAILCyAIQSByQeUARg0BCyAAIAEgAiADIAQQg4GAgAAPCyAAIAEgAiADIAQQgYGAgAALxAIEAX8BfAF/AXwjgICAgABBIGsiBSSAgICAACADuiEGAkACQAJAAkACQAJAIAQgBEEfdSIHcyAHayIHQbUCSQ0AA0AgBkQAAAAAAAAAAGENBSAEQX9KDQIgBkSgyOuF88zhf6MhBiAEQbQCaiIEIARBH3UiB3MgB2siB0G0AksNAAsLIAdBA3QrA6DnwIAAIQggBEF/Sg0BIAYgCKMhBgwDCyAFQQ42AhQgBSABQQxqELWDgIAAIAAgBUEUaiAFKAIAIAUoAgQQsIOAgAA2AgQMAQsgBiAIoiIGmUQAAAAAAADwf2INASAFQQ42AhQgBUEIaiABQQxqELWDgIAAIAAgBUEUaiAFKAIIIAUoAgwQsIOAgAA2AgQLQQEhBAwBCyAAIAYgBpogAhs5AwhBACEECyAAIAQ2AgAgBUEgaiSAgICAAAu9AQEFf0EAIQQCQAJAIAEoAhAiBSABKAIUIgZNDQAgBkEBaiEHIAUgBmshCCABKAIMIAZqIQVBACEEA0ACQCAFIARqLQAAIgZBUGpB/wFxQQpJDQAgBkEuRg0DAkAgBkHFAEYNACAGQeUARw0DCyAAIAEgAiADIAQQgYGAgAAPCyABIAcgBGo2AhQgCCAEQQFqIgRHDQALIAghBAsgACABIAIgAyAEEIOBgIAADwsgACABIAIgAyAEEICBgIAAC9QBAQJ/I4CAgIAAQSBrIgUkgICAgAACQAJAAkACQCADDQAgBA0BCyABKAIUIgMgASgCECIETw0BIAEoAgwhBgNAIAYgA2otAABBUGpB/wFxQQpPDQIgASADQQFqIgM2AhQgBCADRw0ADAILCyAFQQ42AhQgBUEIaiABQQxqELWDgIAAIAAgBUEUaiAFKAIIIAUoAgwQsIOAgAA2AgRBASEDDAELIABEAAAAAAAAAABEAAAAAAAAAIAgAhs5AwhBACEDCyAAIAM2AgAgBUEgaiSAgICAAAvsCQQCfwF+BX8BfiOAgICAAEHAAGsiAySAgICAAEEBIQQCQCACQSBLDQACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQAJAAkACQCAALQAADgYABQECAwQACyABQQQQw4OAgAAgASgCBCABKAIIakHu6rHjBjYAACABIAEoAghBBGo2AggMDgsgACkDCCIFpw4DBQQGBQsgACgCCCAAKAIMIAEQh4GAgAAMDAsgASgCCCEEIAFBARDDg4CAACAEIAEoAgRqQdsAOgAAIAEgBEEBajYCCCAAKAIMIgRFDQYgAkEBaiEGIARBGGwhAiAAKAIIIQBBACEEDAULIAAoAgghByADIAAoAgxBACAAKAIEIgQbNgI4IAMgBzYCNCADIAQ2AjAgA0EANgIsIAMgBEEARyIGNgIoIAMgBzYCJCADIAQ2AiAgA0EANgIcIAMgBjYCGCADQQhqIANBGGoQl4GAgAAgAygCECEEIAMoAgwhByADIANBP2o2AhgCQCAEQQJJDQACQCAEQRVJDQAgByAEIANBGGoQw4GAgAAMAQsgBEECdCEIQQQhBgNAIAcgByAGaiABENuAgIAAIAggBkEEaiIGRw0ACwsgASgCCCEGIAFBARDDg4CAACAGIAEoAgRqQfsAOgAAIAEgBkEBajYCCCADKAIIIQkgBEUNByAAQQRqIQYgAkEBaiEIIARBAnQhCkEAIQAMBgsCQCAALQABDQAgAUEFEMODgIAAQQAhBCABKAIEIAEoAghqIgBBAC0A3sPAgAA6AAQgAEEAKADaw8CAADYAACABIAEoAghBBWo2AggMCwsgAUEEEMODgIAAIAEoAgQgASgCCGpB9OTVqwY2AAAgASABKAIIQQRqNgIIDAkLIAApAxAhCwwHCyAAKQMQIgtCf1UNBgsgBVBFDQcgAyAAKQMQIgs3AwggC0L/////////D1YNByADQYOAgIAANgIcIAMgA0EIajYCGCABQcmGwIAAIANBGGoQ+oOAgAAaDAYLA0ACQCAERQ0AIAEoAgghByABQQEQw4OAgAAgByABKAIEakEsOgAAIAEgB0EBajYCCAsgACABIAYQhoGAgAANBCAAQRhqIQAgBEF/aiEEIAJBaGoiAg0ACwsgASgCCCEEIAFBARDDg4CAACAEIAEoAgRqQd0AOgAAIAEgBEEBajYCCAwECwNAIAcgAGooAgAhBAJAIABFDQAgASgCCCECIAFBARDDg4CAACACIAEoAgRqQSw6AAAgASACQQFqNgIICyAEKAIEIAQoAgggARCHgYCAACABKAIIIQIgAUEBEMODgIAAIAIgASgCBGpBOjoAACABIAJBAWo2AggCQCAGIARB4MPAgAAQvYGAgAAgASAIEIaBgIAADQAgCiAAQQRqIgBGDQIMAQsLIAMgBzYCHCADIAk2AhggA0EYakEEQQQQy4KAgAAMAQsgAyAHNgIcIAMgCTYCGCADQRhqQQRBBBDLgoCAACABKAIIIQQgAUEBEMODgIAAIAQgASgCBGpB/QA6AAAgASAEQQFqNgIIDAILQQEhBAwCCyADIAs3AwggC0L/////////D3xC/////////x9aDQEgA0GEgICAADYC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QX9HDQIgAyAENgJQIANBhoCAgAA2AmQgAyADQdAAajYCYCADQTxqQcmGwIAAIANB4ABqEMiEgIAAIANBADYCOCADQeAAaiADQThqEKuCgIAAIANB4ABqEKmCgIAAIQAgA0HQAGoQqYGAgAAgA0EgahDFg4CAACADQSBqEPiDgIAACyADQRRqEKqBgIAACyADQQhqEKqBgIAADAELIAMgBCADKAJAQThsajYCRCADIAU2AkAgAyAENgI8IAMgBDYCOCADQSxqIANBOGoQ2YCAgAAgAyADKAIQNgJYIAMgAykCCDcDUCADIAMoAhw2AmggAyADKQIUNwNgIANBOGogA0HQAGogA0HgAGogA0EsahDngICAACADQeAAaiADQThqEK+CgIAAIANB4ABqEKmCgIAAIQAgA0EgahDFg4CAACADQSBqEPiDgIAACyADQfAAaiSAgICAACAAC+oFAQN/I4CAgIAAQaABayIDJICAgIAAIANBgAFqIAAQqoKAgAACQAJAIAMoAoABRQ0AIAMgAykDkAE3A1ggAyADKQOIATcDUCADQdAAahCpgoCAACEADAELIAMgAygCjAE2AlggAyADKQKEATcDUCADQQhqIANB0ABqEJWCgIAAIANBgAFqIAEQqoKAgAACQAJAAkAgAygCgAFBAUcNACADIAMpA5ABNwNYIAMgAykDiAE3A1AgA0HQAGoQqYKAgAAhAAwBCyADIAMoAowBNgJYIAMgAykChAE3A1AgA0EUaiADQdAAahC7goCAACADQYABaiACEKqCgIAAAkACQCADKAKAAUEBRw0AIAMgAykDkAE3A1ggAyADKQOIATcDUCADQdAAahCpgoCAACEADAELIAMgAygCjAE2AiggAyADKQKEATcDICADKQIkIQAQs4KAgAAQs4KAgAAgAyAANwJwIANBgAFqIANB8ABqEIOCgIAAIAMoAoQBIQQgAygCgAEiBQ0CIAMgBDYCcCADQYaAgIAANgJUIAMgA0HwAGo2AlAgA0GEAWpByYbAgAAgA0HQAGoQyISAgAAgA0EANgKAASADQdAAaiADQYABahCugoCAACADQdAAahCpgoCAACEAIANB8ABqEKmBgIAAIANBIGoQxYOAgAAgA0EgahD4g4CAAAsgA0EUahCqgYCAAAsgA0EIahCqgYCAAAwBCyADIAMpA5gBNwNoIAMgAykDkAE3A2AgAyADKQOIATcDWCADIAQ2AlQgAyAFNgJQIANBMGogA0HQAGoQ/4GAgAAgAyADKAIQNgJ4IAMgAykCCDcDcCADIAMoAhw2AogBIAMgAykCFDcDgAEgA0HQAGogA0HwAGogA0GAAWogA0EwahDogICAACADQYABaiADQdAAahCrgoCAACADQYABahCpgoCAACEAIANBIGoQxYOAgAAgA0EgahD4g4CAAAsgA0GgAWokgICAgAAgAAvJAwEBfyOAgICAAEHgAGsiAySAgICAACADQShqIAAQqoKAgAACQAJAIAMoAihFDQAgAyADKQM4NwNIIAMgAykDMDcDQCADQcAAahCpgoCAACEADAELIAMgAygCNDYCSCADIAMpAiw3A0AgA0EEaiADQcAAahCVgoCAACADQShqIAEQqoKAgAACQAJAAkAgAygCKEEBRw0AIAMgAykDODcDSCADIAMpAzA3A0AgA0HAAGoQqYKAgAAhAAwBCyADIAMoAjQ2AkggAyADKQIsNwNAIANBEGogA0HAAGoQu4KAgAAgA0EoaiACEKqCgIAAIAMoAihBAUcNASADIAMpAzg3A0ggAyADKQMwNwNAIANBwABqEKmCgIAAIQAgA0EQahCqgYCAAAsgA0EEahCqgYCAAAwBCyADIAMoAjQ2AkggAyADKQIsNwNAIANBHGogA0HAAGoQu4KAgAAgAyADKAIMNgJYIAMgAykCBDcDUCADIAMoAhg2AjAgAyADKQIQNwMoIANBwABqIANB0ABqIANBKGogA0EcahDpgICAACADQShqIANBwABqELGCgIAAIANBKGoQqYKAgAAhAAsgA0HgAGokgICAgAAgAAuyAgEBfyOAgICAAEHAAGsiAiSAgICAACACQRhqIAAQqoKAgAACQAJAIAIoAhhFDQAgAiACKQMoNwM4IAIgAikDIDcDMCACQTBqEKmCgIAAIQAMAQsgAiACKAIkNgI4IAIgAikCHDcDMCACIAJBMGoQlYKAgAAgAkEYaiABEKqCgIAAAkAgAigCGEEBRw0AIAIgAikDKDcDOCACIAIpAyA3AzAgAkEwahCpgoCAACEAIAIQqoGAgAAMAQsgAiACKAIkNgI4IAIgAikCHDcDMCACQQxqIAJBMGoQu4KAgAAgAiACKAIINgIgIAIgAikCADcDGCACQTBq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IAEgCGsgAiADIAQgB0EMaiAGEMmBgIAAIAhBIUkNAiAIIQEgBEF/aiIEQX9HDQALCyAAIAggAiADQQEgBhCVgYCAAAwGCyAIIQEMAgsgASAAIAEgAiADIApBASAAEMaBgIAAIghJDQIgACAIQQJ0aiEAQQAhBSABIAhrIgFBIU8NAAsLIAAgASACIAMgBhDjgICAAAwCCyAIIAEgAUH8xMCAABDghICAAAALQYzFwIAAQRNB7MTAgAAQ34SAgAAACyAHQRBqJICAgIAAC5QBAQJ/AkACQCABKAKQBCIDRQ0AIAEvAZgFIQQgAUHQBUGgBSACG0EIENWBgIAAIAJBAWohASAEIAMvAZoFTw0BIAMgBEECdGpBpAVqIQIDQCACKAIAIgNBoAVqIQIgAUF/aiIBDQALQQAhAQwBCyABQdAFQaAFIAIbQQgQ1YGAgABBACEDCyAAIAE2AgQgACADNgIAC9kFAwF/AX4BfyOAgICAAEGwAWsiAySAgICAACADIAI6AAwgAyABNgIIIANBEGogA0EIahD8gICAAAJAAkACQAJAIAMoAhAiAkECag4CAAECCyAAIAMoAhQ2AgQgAEH/AToAAAwCCyAAQQA2AgwgAEEANgIEIABBBToAAAwBCyADKQIUIQQgA0EANgIkIANBADYCHCADIAQ3AnwgAyACNgJ4IAAgA0EIahD9gICAAAJAAkAgAC0AAEH/AUYNACADIAApAxA3AzggAyAAKQMINwMwIAMgACkDADcDKCADQZABaiADQRxqIANB+ABqIANBKGoQ64OAgAACQCADLQCQAUH/AUYNACADQZABahDBgYCAAAsgA0HAAGpBBGohASADQZABakEEaiEFAkADQCADQeAAaiADQQhqEPuAgIAAAkACQAJAAkAgAygCYCICQQJqDgIABQELIAMoAmQhAgwBCyADIAMpAmQiBDcCcCADIAI2AmwgA0H4AGogA0EIahD9gICAACADLQB4Qf8BRw0BIAMoAnwhAiADQewAahDFg4CAACADQewAahD4g4CAAAsgAEH/AToAACAAIAI2AgQMBAsgBSADKQOIATcCECAFIAMpA4ABNwIIIAUgAykDeDcCACADIAMpApABNwNAIAMgAykCmAE3A0ggAyADKQKgATcDUCADIAMoAqgBNgJYIAMgBDcCcCADIAI2AmwgAyABKQIQNwOIASADIAEpAgg3A4ABIAMgASkCADcDeCADQZABaiADQRxqIANB7ABqIANB+ABqEOuDgIAAIAMtAJABQf8BRg0AIANBkAFqEMGBgIAADAALCyAAQQU6AAAgAyADKQIcNwCTASAAIAMpAJABNwABIAMgAygCJDYAmwEgACADKQCXATcACAwCCyADQfgAahDFg4CAACADQfgAahD4g4CAAAsgA0EcahDxg4CAAAsgA0GwAWokgICAgAALfAEBfyOAgICAAEEQayICJICAgIAAIAFBADYCCCABIAEoAhRBAWo2AhQgAkEEaiABQQxqIAEQtoOAgAAgAigCCCEBAkACQCACKAIEQQJHDQAgAEF/NgIAIAAgATYCBAwBCyAAIAEgAigCDBC/g4CAAAsgAkEQaiSAgICAAAt8AQF/I4CAgIAAQRBrIgIkgICAgAAgAUEANgIIIAEgASgCFEEBajYCFCACQQRqIAFBDGogARC2g4CAACACKAIIIQECQAJAIAIoAgRBAkcNACAAQX82AgAgACABNgIEDAELIAAgASACKAIMEOyDgIAACyACQRBqJICAgIAAC/kBAQZ/I4CAgIAAQRBrIgEkgICAgAAgASAAEJGCgIAAIAEoAgQhAiABKAIAIQNBACEEIABBADYCCCAAQQQ2AgAgAUKAgICAwAA3AgggAUEIahCtgoCAACAAIAAoAgAiBTYCDCAAIAU2AgQCQCACRQ0AIAMhAANAQQQhBQJAAkACQCAAKAIAQYCAgIB4cyIGQQUgBkEFSRsiBkEESw0AIAZBAkcNAiADIARBOGxqQQRqIQZBECEFDAELQQwhBSAAIQYLIAYQwIGAgAALIAAgBWoQwIGAgAAgBEEBaiEEIABBOGohACACQX9qIgINAAsLIAFBEGokgICAgAAL1AIBBn8jgICAgABBMGsiAySAgICAAAJAAkACQCABKAIQRQ0AIAMgAUEQaiIEKAIINgIYIAMgBCkCADcDECADIAEoAgg2AiggAyABKQIANwMgIANBBGogA0EQaiADQSBqIAIgAUEMaiABQRxqEM2AgIAAIAEoAgwhBSADKAIMIQYgAygCBCEEIAMoAgghBwwBCyABKAIMIQVBACEHEOaAgIAAIgRBADsBmgUgBEEANgKQBCAFQQA2AgQgBSAENgIAIAQvAZoFIgZBC08NASAEIAZBAWo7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AQsLIAAgAikDMDcDGCAAIAIpAyg3AxAgACACKQMgNwMIIAAgAikDGDcDAAsgAkGgAWokgICAgAAL1wICBH8BfiOAgICAAEEQayICJICAgIAAIAJCADcDCAJAAkAgASgCBCIDQQdLDQAgAkKBygA3AwggAkEIahDUgoCAACEEQQEhBQwBCyACQQhqQQggASgCACIEQQhByMfAgAAQ3YKAgAAgASADQXhqIgM2AgQgASAEQQhqNgIAIAIgAikDCBDOgoCAACACKAIEIQQgAigCACEFCwJAAkACQCAFQQFHDQAgAEF+NgIAIAAgBDYCBAwBCwJAIAMgBE8NACACQQhqQSVBAUEAEOKDgIAAIAIpAwghBhDYgYCAAEEMQQQQ1IGAgAAiAUUNAiABIAY3AgQgAUGAgICAeDYCACAAIAE2AgQgAEF+NgIADAELIAAgBDYCCCAAQX82AgAgASADIARrNgIEIAAgASgCACIDNgIEIAEgAyAEajYCAAsgAkEQaiSAgICAAA8LQQRBDBDEhICAAAALtgIBA38jgICAgABBIGsiAySAgICAAAJAAkAgAg0AQQBB+MXAgABBsMXAgAAQtIKAgAAhAiAAQX42AgAgACACNgIEDAELIANBFGogARDhgYCAACADKAIYIQQCQCADKAIUIgVBfkcNACAAQX42AgAgACAENgIEDAELIAMgAygCHDYCECADIAQ2AgwgAyAFNgIIAkACQCACQQFHDQBBAUH4xcCAAEGwxcCAABC0goCAACECDAELIANBFGogARDhgYCAACADKAIYIQIgAygCFCIBQX5GDQAgAygCHCEEIAAgAygCEDYCDCAAIAMpAgg3AgQgACAENgIYIAAgAjYCFCAAIAE2AhAgAEGCgICAeDYCAAwBCyAAQX42AgAgACACNgIEIANBCGoQ2oGAgAALIANBIGokgICAgAALiQMBBH8jgICAgABB0ABrIgMkgICAgAAgAyACNgIIIAMgATYCBCADQQxqIANBBGoQ24GAgAACQAJAAkAgAy0ADEEBRw0AIAMoAhAhAgwBCyADIAMpAhQ3AzAgAyADKQIcNwM4IAMgAykCJDcDQCADIAMvASw7AUgCQCADLQANQQFxRQ0AAkAgAygCCA0AQQFB+MbAgABBsMXAgAAQtIKAgAAhAiAAQX42AgAgACACNgIEDAMLIAMoAhAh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KAIINgIUIAAgASkCADcCDAudBwEDfyOAgICAAEEgayICJICAgIAAAkACQAJAAkACQAJAAkAgASgCACIDQYCAgIB4cw4FAAECAwQFCwJAAkAgASgCBEF/Rg0AIAIgAUEEaiIBKAIINgIYIAIgASkCADcDEAwBCyACQRBqIAEoAgggASgCDBC4goCAAAsgACACKAIYNgIMIAAgAikDEDcCBCAAQYCAgIB4NgIADAULAkACQCABKAIEQX9GDQAgAiABQQRqIgEoAgg2AhggAiABKQIANwMQDAELIAJBEGogASgCCCABKAIMELiCgIAACyAAIAIoAhg2AgwgACACKQMQNwIEIABBgYCAgHg2AgAMBAsgAUEEaiEDAkACQCABKAIQQX9GDQAgAiABQRBqIgQoAgg2AgggAiAEKQIANwMADAELIAIgASgCFCABKAIYELiCgIAACwJAAkAgAygCAEF/Rg0AIAIgAygCCDYCGCACIAMpAgA3AxAMAQsgAkEQaiABKAIIIAEoAgwQuIKAgAALIAAgAigCGDYCDCAAIAIpAxA3AgQgACACKAIINgIYIAAgAikDADcCECAAQYKAgIB4NgIADAMLIAAgASkCKDcCKCAAIAEpAiA3AiAgACABKQIYNwIYIAAgASkCEDcCEAJAAkAgASgCBEF/Rg0AIAIgAUEEaiIBKAIINgIYIAIgASkCADcDEAwBCyACQRBqIAEoAgggASgCDBC4goCAAAsgACACKAIYNgIMIAAgAikDEDcCBCAAQYOAgIB4NgIADAILIAAgASkCKDcCKCAAIAEpAiA3AiAgACABKQIYNwIYIAAgASkCEDcCEAJAAkAgASgCBEF/Rg0AIAIgAUEEaiIBKAIINgIYIAIgASkCADcDEAwBCyACQRBqIAEoAgggASgCDBC4goCAAAsgACACKAIYNgIMIAAgAikDEDcCBCAAQYSAgIB4NgIADAELIAAgASkCMDcCMCAAIAEpAig3AiggACABKQIgNwIgIAAgASkCGDcCGCABQQxqIQQCQAJAIANBf0YNACACIAEoAgg2AhggAiABKQIANwMQDAELIAJBEGogASgCBCABKAIIELiCgIAACyAAIAIoAhg2AgggACACKQMQNwIAAkACQCAEKAIAQX9GDQAgAiAEKAIINgIYIAIgBCkCADcDEAwBCyACQRBqIAEoAhAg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QQEhBAwBCyABpyEDQQAhBAsgACADNgIEIAAgBDYCACACQTBqJICAgIAADwtBBEEMEMSEgIAAAAvMAQEDf0GczcCAACECQRghAwJAAkACQAJAAkACQAJAAkACQCABKAIAIgRBgICAgHhzQQggBEEASBsOCQAIAQIDBAUGBwALQfHPwIAAIQJBKCEDDAcLQbTNwIAAIQJBHiEDDAYLQdLNwIAAIQJBESEDDAULQePNwIAAIQJBGSEDDAQLQfzNwIAAIQJBPCEDDAMLQbjOwIAAIQJBHyEDDAILQdfOwIAAIQJB0gAhAwwBCyABKAIIIQMgASgCBCECCyAAIAM2AgQgACACNgIACzwBAX8Q2IGAgAACQEEMQQQQ1IGAgAAiAQ0AQQRBDBDEhICAAAALIAEgACgCCDYCCCABIAApAgA3AgAgAQv+BQECfyOAgICAAEHQAGsiAiSAgICAAAJAAkACQAJAAkACQAJAAkACQAJAIAAoAgAiA0GAgICAeHNBCCADQQBIGw4JAAECAwQFBgcIAAsgAiAAQQRqNgJIIAJBmoCAgAA2AjwgAiACQcgAajYCOCABKAIAIAEoAgRB04XAgAAgAkE4ahDehICAACEADAgLIAIgAEEEajYCNCACIAAQz4KAgAAgAiACKQMANwJIIAJBm4CAgAA2AkQgAkGCgICAADYCPCACIAJBNGo2AkAgAiACQcgAajYCOCABKAIAIAEoAgRBxYbAgAAgAkE4ahDehICAACEADAcLIAIgAC0ABDoANCACQQhqIAAQz4KAgAAgAiACKQMINwJIIAJBnICAgAA2AkQgAkGCgICAADYCPCACIAJBNGo2AkAgAiACQcgAajYCOCABKAIAIAEoAgRB+oPAgAAgAkE4ahDehICAACEADAYLIAJBEGogABDPgoCAACACIAIpAxA3AkggAkGCgICAADYCPCACIAJByABqNgI4IAEoAgAgASgCBEHJhsCAACACQThqEN6EgIAAIQAMBQsgAiAAKAIENgI0IAJBGGogABDPgoCAACACIAIpAxg3AkggAkGLgICAADYCRCACQYKAgIAANgI8IAIgAkE0ajYCQCACIAJByABqNgI4IAEoAgAgASgCBEGXhMCAACACQThqEN6EgIAAIQAMBAsgASgCAEGpz8CAAEHIACABKAIEKAIMEYOAgIAAgICAgAAhAAwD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gIAAIAUoAhAhBAwBCyAFKQLAAiEGIAVBpAFqIARBmAH8CgAAIAUgBjcCnAECQCAFQZwBahCag4CAAA0AIAFBIGoQmoOAgAANACAFQbwCaiABIAVB3ABqIAIgAxDpgoCAAAJAAkAgBSkAvAIgBSkAHIUgBUG8AmpBCGopAAAgBUEcakEIaikAAIWEIAVBvAJqQRBqKQAAIAVBHGpBEGopAACFIAVBvAJqQRhqKQAAIAVBHGpBGGopAACFhIRQRQ0AQQAhBAwBCyAFQQM2AuADIAVBCGogBUHgA2oQ4oKAgAAgBSgCCCEEIABBkNTAgAA2AgggACAENgIEQQEhBAsgACAENgIADAILIAVBAzYCvAIgBSAFQbwCahDigoCAACAFKAIAIQQLIABBkNTAgAA2AgggACAENgIEIABBATYCAAsgBUHwA2okgICAgAALkAICA38CfiAAQdAAaiEDAkACQAJAAkAgAkGAASAALQDQASIEayIFSQ0AIAQNAQwCCyADIARqIAIgASACQczQwIAAELuEgIAAIAIgBGohBAwCCyADIARqIAUgASAFQazQwIAAELuEgIAAIAAgACkDQEIBfCIGNwNAIAAgACkDSCAGUK18NwNIIAAgA0EBEPaCgIAAIAIgBWshAiABIAVqIQELIAJB/wBxIQQgASACQYD///8HcWohBQJAIAJBB3YiAkUNACAAIAApA0AiBiACrXwiBzcDQCAAIAApA0ggByAGVK18NwNIIAAgASACEPaCgIAACyADIAQgBSAEQbzQwIAAELuEgIAACyAAIAQ6ANABC4wEAgJ/AX4jgICAgABBsAJrIgIkgICAgAAgAkEIaiABEKaDgIAAIAJCADcDYCACQgA3A1ggAkIANwNQIAJCADcDSCACQgA3A4ABIAJCADcDeCACQgA3A3AgAkIANwNoIAJByABqQSAgAkEIakEgQYzRwIAAELuEgIAAIAJB6ABqQSAgAkEIakEgakEgQZzRwIAAELuEgIAAIAIgAikDYDcDyAEgAiACKQNYNwPAASACIAIpA1A3A7gBIAIgAikDSDcDsAEgAiACKQOAATcD6AEgAiACKQN4NwPgASACIAIpA3A3A9gBIAIgAikDaDcD0AEgAkGPAmogAkHQAWoQnoOAgABBASEBAkACQCACLQCvAkEBRg0AIAJBATYCiAEgAiACQYgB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IAMgDjYCtAEgAyACNgKwASADIA9BmN+olARqIg82AlAgAyARQZGJ3YkHaiIRNgJMIAMgEkHP94Oue2oiEjYCSCADIBNBpbfXzX5qIhM2AkQgA0HgAWogA0HoAGogA0HQAWogA0HEAGoQ9IKAgAAgAyADKQLgATcDaCADIAMpAugBNwNwIAMgEjYC7AEgAyATNgLoASADIA82AuQBIAMgETYC4AEgA0HEAGogA0HQAWogA0HoAGogA0HgAWoQ9IKAgAAgAyADKQJMNwPYASADIAMpAkQ3A9ABIAMgF0HbhNvKA2oiDzYCUCADIBZB8aPEzwVqIhE2AkwgAyAVQaSF/pF5aiISNgJIIAMgFEHVvfHYemoiEzYCRCADQeABaiADQegAaiADQdABaiADQcQAahD0goCAACADIAMpAuABNwNoIAMgAykC6AE3A3AgAyASNgLsASADIBM2AugBIAMgDzYC5AEgAyARNgLgASADQcQAaiADQdABaiADQegAaiADQeABahD0goCAACADIAMpAkw3A9gBIAMgAykCRDcD0AEgAyAbQZjVnsB9aiIPNgJQIAMgGkGBto2UAWoiETYCTCADIBlBvovGoQJqIhI2AkggAyAYQcP7sagFaiITNgJEIANB4AFqIANB6ABqIANB0AFqIANBxABqEPSCgIAAIAMgAykC4AE3A2ggAyADKQLoATcDcCADIBI2AuwBIAMgEzYC6AEgAyAPNgLkASADIBE2AuABIANBxABqIANB0AFqIANB6ABqIANB4AFqEPSCgIAAIAMgAykCTDcD2AEgAyADKQJENwPQASADIBxB9Lr5lQdqIg82AlAgAyAQQf7j+oZ4aiIQNgJMIAMgDkGnjfDeeWoiDjYCSCADIAJB9OLvjHxqIgI2AkQgA0HgAWogA0HoAGogA0HQAWogA0HEAGoQ9IKAgAAgAyADKQLgATcDaCADIAMpAugBNwNwIAMgDjYC7AEgAyACNgLoASADIA82AuQBIAMgEDYC4AEgA0HEAGogA0HQAWogA0HoAGogA0HgAWoQ9IKAgAAgAyADKQJMNwPYASADIAMpAkQ3A9ABIANBgAFqIANBwAFqIANBkAFqIANBoAFqIANBsAFqEPWCgIAAIAMoAoABIQIgAygChAEhDiADKAKIASEQIAMgAygCjAFBwdPtpH5qIg82AlAgAyAQQYaP+f1+aiIQNgJMIAMgDkHGu4b+AGoiDjYCSCADIAJBzMOyoAJqIgI2AkQgA0HgAWogA0HoAGogA0HQAWogA0HEAGoQ9IKAgAAgAyADKQLgATcDaCADIAMpAugBNwNwIAMgDjYC7AEgAyACNgLoASADIA82AuQBIAMgEDYC4AEgA0HEAGogA0HQAWogA0HoAGogA0HgAWoQ9IKAgAAgAyADKQJMNwPYASADIAMpAkQ3A9ABIANBwAFqIANBkAFqIANBoAFqIANBsAFqIANBgAFqEPWCgIAAIAMoAsABIQIgAygCxAEhDiADKALIASEQIAMgAygCzAFB79ik7wJqIg82AlAgAyAQQaqJ0tMEaiIQNgJMIAMgDkHc08LlBWoiDjYCSCADIAJB2pHmtwdqIgI2AkQgA0HgAWogA0HoAGogA0HQAWogA0HEAGoQ9IKAgAAgAyADKQLgATcDaCADIAMpAugBNwNwIAMgDjYC7AEgAyACNgLoASADIA82AuQBIAMgEDYC4AEgA0HEAGogA0HQAWogA0HoAGogA0HgAWoQ9IKAgAAgAyADKQJMNwPYASADIAMpAkQ3A9ABIANBkAFqIANBoAFqIANBsAFqIANBgAFqIANBwAFqEPWCgIAAIAMoApABIQIgAygClAEhDiADKAKYASEQIAMgAygCnAFB0qL5wXlqIg82AlAgAyAQQe2Mx8F6aiIQNgJMIAMgDkHIz4yAe2oiDjYCSCADIAJBx//l+ntqIgI2AkQgA0HgAWogA0HoAGogA0HQAWogA0HEAGoQ9IKAgAAgAyADKQLgATcDaCADIAMpAugBNwNwIAMgDjYC7AEgAyACNgLoASADIA82AuQBIAMgEDYC4AEgA0HEAGogA0HQAWogA0HoAGogA0HgAWoQ9IKAgAAgAyADKQJMNwPYASADIAMpAkQ3A9ABIANBoAFqIANBsAFqIANBgAFqIANBwAFqIANBkAFqEPWCgIAAIAMoAqABIQIgAygCpAEhDiADKAKoASEQIAMgAygCrAFB85eAt3xqIg82AlAgAyAQQceinq19aiIQNgJMIAMgDkHRxqk2aiIONgJIIAMgAkHn0qShAWoiAjYCRCADQeABaiADQegAaiADQdABaiADQcQAahD0goCAACADIAMpAuABNwNoIAMgAykC6AE3A3AgAyAONgLsASADIAI2AugBIAMgDzYC5AEgAyAQNgLgASADQcQAaiADQdABaiADQegAaiADQeABahD0goCAACADIAMpAkw3A9gBIAMgAykCRDcD0AEgA0GwAWogA0GAAWogA0HAAWogA0GQAWogA0GgAWoQ9YKAgAAgAygCsAEhAiADKAK0ASEOIAMoArgBIRAgAyADKAK8AUGFldy9AmoiDzYCUCADIBBBuMLs8AJqIhA2AkwgAyAOQfzbsekEaiIONgJIIAMgAkGTmuCZBWoiAjYCRCADQeABaiADQegAaiADQdABaiADQcQAahD0goCAACADIAMpAuABNwNoIAMgAykC6AE3A3AgAyAONgLsASADIAI2AugBIAMgDzYC5AEgAyAQNgLgASADQcQAaiADQdABaiADQegAaiADQeABahD0goCAACADIAMpAkw3A9gBIAMgAykCRDcD0AEgA0GAAWogA0HAAWogA0GQAWogA0GgAWogA0GwAWoQ9YKAgAAgAygCgAEhAiADKAKEASEOIAMoAogBIRAgAyADKAKMAUHU5qmoBmoiDzYCUCADIBBBu5WoswdqIhA2AkwgAyAOQa6Si454aiIONgJIIAMgAkGF2ciTeWoiAjYCRCADQeABaiADQegAaiADQdABaiADQcQAahD0goCAACADIAMpAuABNwNoIAMgAykC6AE3A3AgAyAONgLsASADIAI2AugBIAMgDzYC5AEgAyAQNgLgASADQcQAaiADQdABaiADQegAaiADQeABahD0goCAACADIAMpAkw3A9gBIAMgAykCRDcD0AEgA0HAAWogA0GQAWogA0GgAWogA0GwAWogA0GAAWoQ9YKAgAAgAygCwAEhAiADKALEASEOIAMoAsgBIRAgAyADKALMAUGh0f+VemoiDzYCUCADIBBBy8zpwHpqIhA2AkwgAyAOQfCWrpJ8aiIONgJIIAMgAkGjo7G7fGoiAjYCRCADQeABaiADQegAaiADQdABaiADQcQAahD0goCAACADIAMpAuABNwNoIAMgAykC6AE3A3AgAyAONgLsASADIAI2AugBIAMgDzYC5AEgAyAQNgLgASADQcQAaiADQdABaiADQegAaiADQeABahD0goCAACADIAMpAkw3A9gBIAMgAykCRDcD0AEgA0GQAWogA0GgAWogA0GwAWogA0GAAWogA0HAAWoQ9YKAgAAgAygCkAEhAiADKAKUASEOIAMoApgBIRAgAyADKAKcAUGZ0MuMfWoiDzYCUCADIBBBpIzktH1qIhA2AkwgAyAOQYXruKB/aiIONgJIIAMgAkHwwKqDAWoiAjYCRCADQeABaiADQegAaiADQdABaiADQcQAahD0goCAACADIAMpAuABNwNoIAMgAykC6AE3A3AgAyAONgLsASADIAI2AugBIAMgDzYC5AEgAyAQNgLgASADQcQAaiADQdABaiADQegAaiADQeABahD0goCAACADIAMpAkw3A9gBIAMgAykCRDcD0AEgA0GgAWogA0GwAWogA0GAAWogA0HAAWogA0GQAWoQ9YKAgAAgAygCoAEhAiADKAKkASEOIAMoAqgBIRAgAyADKAKsAUGWgpPNAWoiDzYCUCADIBBBiNjd8QFqIhA2AkwgAyAOQczuoboCaiIONgJIIAMgAkG1+cKlA2oiAjYCRCADQeABaiADQegAaiADQdABaiADQcQAahD0goCAACADIAMpAuABNwNoIAMgAykC6AE3A3AgAyAONgLsASADIAI2AugBIAMgDzYC5AEgAyAQNgLgASADQcQAaiADQdABaiADQegAaiADQeABahD0goCAACADIAMpAkw3A9gBIAMgAykCRDcD0AEgA0GwAWogA0GAAWogA0HAAWogA0GQAWogA0GgAWoQ9YKAgAAgAygCsAEhAiADKAK0ASEOIAMoArgBIRAgAyADKAK8AUGzmfDIA2oiDzYCUCADIBBBytTi9gRqIhA2AkwgAyAOQc+U89wFaiIONgJIIAMgAkHz37nBBmoiAjYCRCADQeABaiADQegAaiADQdABaiADQcQAahD0goCAACADIAMpAuABNwNoIAMgAykC6AE3A3AgAyAONgLsASADIAI2AugBIAMgDzYC5AEgAyAQNgLgASADQcQAaiADQdABaiADQegAaiADQeABahD0goCAACADIAMpAkw3A9gBIAMgAykCRDcD0AEgA0GAAWogA0HAAWogA0GQAWogA0GgAWogA0GwAWoQ9YKAgAAgAygCgAEhAiADKAKEASEOIAMoAogBIRAgAyADKAKMAUHuhb6kB2oiDzYCUCADIBBB78aVxQdqIhA2AkwgAyAOQZTwoaZ4aiIONgJIIAMgAkGIhJzmeGoiAjYCRCADQeABaiADQegAaiADQdABaiADQcQAahD0goCAACADIAMpAuABNwNoIAMgAykC6AE3A3AgAyAONgLsASADIAI2AugBIAMgDzYC5AEgAyAQNgLgASADQcQAaiADQdABaiADQegAaiADQeABahD0goCAACADIAMpAkw3A9gBIAMgAykCRDcD0AEgA0HAAWogA0GQAWogA0GgAWogA0GwAWogA0GAAWoQ9YKAgAAgAygCwAEhAiADKALEASEOIAMoAsgBIRAgAyADKALMAUH6//uFeWoiDzYCUCADIBBB69nBonpqIhA2AkwgAyAOQffH5vd7aiIONgJIIAMgAkHy8cWzfGoiAjYCRCADQeABaiADQegAaiADQdABaiADQcQAahD0goCAACADIAMpAuABNwNoIAMgAykC6AE3A3AgAyAONgLsASADIAI2AugBIAMgDzYC5AEgAyAQNgLgASADQcQAaiADQdABaiADQegAaiADQeABahD0goCAACADIAMpAkwiHTcD2AEgAyADKQJEIh43A9ABIAMoAnQgBGohBCADKAJwIAVqIQUgAygCbCAIaiEIIAMoAmggCWohCSAdpyAHaiEHIB6nIAtqIQsgAygC3AEgBmohBiADKALUASAKaiEKIAEgDEcNAAsLIAAgBDYCHCAAIAU2AhggACAGNgIUIAAgBzYCECAAIAg2AgwgACAJNgIIIAAgCjYCBCAAIAs2AgAgA0HwAWokgICAgAAPC0GE1cCAAEErQbDVwIAAEPGCgIAAAAueAQEDfyOAgICAAEEQayIEJICAgIAAIAQgAjYCDCAEIAE2AgggBEEIahC8hICAACEFAkAgAygCECIGDQBBwNXAgAAQ/4SAgAAACyAAIAI2AgQgACABNgIAIABBADYCHCAAIAMpAgA3AgggACADKQIINwIQIAAgAygCEDYCGCAAIAUgAygCBCAGbiIDIAUgA0kbNgIgIARBEGokgICAgAAL3AEBB38gACACKAIIIgRBGncgBEEVd3MgBEEHd3MgAygCDGogASgCDGogASgCCCIFIAIoAgwiBnMgBHEgBXNqIgcgASgCBGoiCDYCDCAAIAEoAgAiCSACKAIEIgpzIAIoAgAiAnEgCSAKcXMgAkEedyACQRN3cyACQQp3c2ogB2oiATYCBCAAIAkgBSADKAIIaiAGIAggBiAEc3FzaiAIQRp3IAhBFXdzIAhBB3dzaiIEajYCCCAAIAFBHncgAUETd3MgAUEKd3MgASAKIAJzcSAKIAJxc2ogBGo2AgAL7QEBA38gACABKAIIIgVBGXcgBUEOd3MgBUEDdnMgASgCDGogAygCCGogBCgCBCIGQQ93IAZBDXdzIAZBCnZzaiIGNgIMIAAgBSABKAIEIgdBGXcgB0EOd3MgB0EDdnNqIAMoAgRqIAQoAgAiBUEPdyAFQQ13cyAFQQp2c2oiBTYCCCAAIAcgASgCACIBQRl3IAFBDndzIAFBA3ZzaiADKAIAaiAGQQ93IAZBDXdzIAZBCnZzajYCBCAAIAEgBCgCDGogAigCDCIBQRl3IAFBDndzIAFBA3ZzaiAFQQ93IAVBDXdzIAVBCnZzajYCAAu/SwQBfwh+AX9QfiOAgICAAEGwAmsiAySAgICAACADQQBBgAH8CwAgACkDOCEEIAApAzAhBSAAKQMoIQYgACkDICEHIAApAxghCCAAKQMQIQkgACkDCCEKIAApAwAhCwJAIAJFDQAgASACQQd0aiEMA0BBACECA0AgAyACaiABIAJqKQAAIg1COIYgDUKA/gODQiiGhCANQoCA/AeDQhiGIA1CgICA+A+DQgiGhIQgDUIIiEKAgID4D4MgDUIYiEKAgPwHg4QgDUIoiEKA/gODIA1COIiEhIQ3AwAgAkEIaiICQYABRw0ACyADIAMpAxAiDjcD+AEgAyADKQMYIg83A/ABIAMgAykDACINNwPYASADIAMpAwgiEDcD0AEgAyADKQMwIhE3A5gBIAMgAykDOCISNwOQASADIAMpAyAiEzcDiAEgAyADKQMoIhQ3A4ABIAMpA1ghFSADIAMpA1AiFjcDuAEgAyAVNwOwASADKQNIIRcgAyADKQNAIhg3A6gBIAMgFzcDoAEgAykDeCEZIAMgAykDcCIaNwPIASADIBk3A8ABIAMpA2ghGyADIAMpA2AiHDcD6AEgAyAbNwPgASADIBc3A5gCIAMgFjcDkAIgA0GgAmogA0HQAWogA0HwAWogA0GQAmogA0HAAWoQ94KAgAAgAyAVNwOYAiADIBw3A5ACIANBgAJqIANB8AFqIANBgAFqIANBkAJqIANBoAJqEPeCgIAAIAMpA4ACIR0gAykDiAIhHiADKQOgAiEfIAMpA6gCISAgAyAbNwOYAiADIBo3A5ACIANB0AFqIANBgAFqIANBkAFqIANBkAJqIANBgAJqEPeCgIAAIAMgGTcDmAIgAyAgNwOQAiADQfABaiADQZABaiADQaABaiADQZACaiADQdABahD3goCAACADKQPwASEhIAMpA/gBISIgAykD0AEhIyADKQPYASEkIAMgHzcDmAIgAyAeNwOQAiADQYABaiADQaABaiADQbABaiADQZACaiADQfABahD3goCAACADIB03A5gCIAMgJDcDkAIgA0GQAWogA0GwAWogA0HgAWogA0GQAmogA0GAAWoQ94KAgAAgAykDkAEhJSADKQOYASEmIAMpA4ABIScgAykDiAEhKCADICM3A5gCIAMgIjcDkAIgA0GgAWogA0HgAWogA0HAAWogA0GQAmogA0GQAWoQ94KAgAAgAyAhNwOYAiADICg3A5ACIANBsAFqIANBwAFqIANBoAJqIANBkAJqIANBoAFqEPeCgIAAIAMpA7ABISkgAykDuAEhKiADKQOgASErIAMpA6gBISwgAyAnNwOYAiADICY3A5ACIANB4AFqIANBoAJqIANBgAJqIANBkAJqIANBsAFqEPeCgIAAIAMgJTcDmAIgAyAsNwOQAiADQcABaiADQYACaiADQdABaiADQZACaiADQeABahD3goCAACADKQPAASEtIAMpA8gBIS4gAykD4AEhLyADKQPoASEwIAMgKzcDmAIgAyAqNwOQAiADQaACaiADQdABaiADQfABaiADQZACaiADQcABahD3goCAACADICk3A5gCIAMgMDcDkAIgA0GAAmogA0HwAWogA0GAAWogA0GQAmogA0GgAmoQ94KAgAAgAykDgAIhMSADKQOIAiEyIAMpA6ACITMgAykDqAIhNCADIC83A5gCIAMgLjcDkAIgA0HQAWogA0GAAWogA0GQAWogA0GQAmogA0GAAmoQ94KAgAAgAyAtNwOYAiADIDQ3A5ACIANB8AFqIANBkAFqIANBoAFqIANBkAJqIANB0AFqEPeCgIAAIAMpA/ABITUgAykD+AEhNiADKQPQASE3IAMpA9gBITggAyAzNwOYAiADIDI3A5ACIANBgAFqIANBoAFqIANBsAFqIANBkAJqIANB8AFqEPeCgIAAIAMgMTcDmAIgAyA4NwOQAiADQZABaiADQbABaiADQeABaiADQZACaiADQYABahD3goCAACADKQOQASE5IAMpA5gBITogAykDgAEhOyADKQOIASE8IAMgNzcDmAIgAyA2NwOQAiADQaABaiADQeABaiADQcABaiADQZACaiADQZABahD3goCAACADIDU3A5gCIAMgPDcDkAIgA0GwAWogA0HAAWogA0GgAmogA0GQAmogA0GgAWoQ94KAgAAgAykDsAEhPSADKQO4ASE+IAMpA6ABIT8gAykDqAEhQCADIDs3A5gCIAMgOjcDkAIgA0HgAWogA0GgAmogA0GAAmogA0GQAmogA0GwAWoQ94KAgAAgAyA5NwOYAiADIEA3A5ACIANBwAFqIANBgAJqIANB0AFqIANBkAJqIANB4AFqEPeCgIAAIAMpA8ABIUEgAykDyAEhQiADKQPgASFDIAMpA+gBIUQgAyA/NwOYAiADID43A5ACIANBoAJqIANB0AFqIANB8AFqIANBkAJqIANBwAFqEPeCgIAAIAMgPTcDmAIgAyBENwOQAiADQYACaiADQfABaiADQYABaiADQZACaiADQaACahD3goCAACADKQOAAiFFIAMpA4gCIUYgAykDoAIhRyADKQOoAiFIIAMgQzcDmAIgAyBCNwOQAiADQdABaiADQYABaiADQZABaiADQZACaiADQYACahD3goCAACADIEE3A5gCIAMgSDcDkAIgA0HwAWogA0GQAWogA0GgAWogA0GQAmogA0HQAWoQ94KAgAAgAykD8AEhSSADKQP4ASFKIAMpA9ABIUsgAykD2AEhTCADIEc3A5gCIAMgRjcDkAIgA0GAAWogA0GgAWogA0GwAWogA0GQAmogA0HwAWoQ94KAgAAgAyBFNwOYAiADIEw3A5ACIANBkAFqIANBsAFqIANB4AFqIANBkAJqIANBgAFqEPeCgIAAIAMpA5ABIU0gAykDmAEhTiADKQOAASFPIAMpA4gBIVAgAyBLNwOYAiADIEo3A5ACIANBoAFqIANB4AFqIANBwAFqIANBkAJqIANBkAFqEPeCgIAAIAMgSTcDmAIgAyBQNwOQAiADQbABaiADQcABaiADQaACaiADQZACaiADQaABahD3goCAACADKQOwASFRIAMpA7gBIVIgAykDoAEhUyADKQOoASFUIAMgTzcDmAIgAyBONwOQAiADQeABaiADQaACaiADQYACaiADQZACaiADQbABahD3goCAACADIE03A5gCIAMgVDcDkAIgA0HAAWogA0GAAmogA0HQAWogA0GQAmogA0HgAWoQ94KAgAAgAykDwAEhVSADKQPIASFWIAMpA+ABIVcgAykD6AEhWCADIFM3A5gCIAMgUjcDkAIgA0GgAmogA0HQAWogA0HwAWogA0GQAmogA0HAAWoQ94KAgAAgAyBRNwOYAiADIFg3A5ACIANBgAJqIANB8AFqIANBgAFqIANBkAJqIANBoAJqEPeCgIAAIAkgCoUgC4MgCSAKg4UgC0IkiSALQh6JhSALQhmJhXwgDSAEIAdCMokgB0IuiYUgB0IXiYV8IAUgBoUgB4MgBYV8fEKi3KK5jfOLxcIAfCJZfCINQiSJIA1CHomFIA1CGYmFIA0gCiALhYMgCiALg4V8IAUgEHwgWSAIfCJZIAYgB4WDIAaFfCBZQjKJIFlCLomFIFlCF4mFfELNy72fkpLRm/EAfCJafCIQQiSJIBBCHomFIBBCGYmFIBAgDSALhYMgDSALg4V8IAYgDnwgWiAJfCJaIFkgB4WDIAeFfCBaQjKJIFpCLomFIFpCF4mFfEKv9rTi/vm+4LV/fCJbfCIOQiSJIA5CHomFIA5CGYmFIA4gECANhYMgECANg4V8IAcgD3wgWyAKfCJbIFogWYWDIFmFfCBbQjKJIFtCLomFIFtCF4mFfEK8t6eM2PT22ml8Ilx8Ig9CJIkgD0IeiYUgD0IZiYUgDyAOIBCFgyAOIBCDhXwgWSATfCBcIAt8IhMgWyBahYMgWoV8IBNCMokgE0IuiYUgE0IXiYV8Qrjqopq/y7CrOXwiXHwiWUIkiSBZQh6JhSBZQhmJhSBZIA8gDoWDIA8gDoOFfCAUIFp8IFwgDXwiWiATIFuFgyBbhXwgWkIyiSBaQi6JhSBaQheJhXxCmaCXsJu+xPjZAHwiFHwiDUIkiSANQh6JhSANQhmJhSANIFkgD4WDIFkgD4OFfCARIFt8IBQgEHwiWyBaIBOFgyAThXwgW0IyiSBbQi6JhSBbQheJhXxCm5/l+MrU4J+Sf3wiEXwiEEIkiSAQQh6JhSAQQhmJhSAQIA0gWYWDIA0gWYOFfCASIBN8IBEgDnwiEyBbIFqFgyBahXwgE0IyiSATQi6JhSATQheJhXxCmIK2093al46rf3wiEXwiDkIkiSAOQh6JhSAOQhmJhSAOIBAgDYWDIBAgDYOFfCAYIFp8IBEgD3wiWiATIFuFgyBbhXwgWkIyiSBaQi6JhSBaQheJhXxCwoSMmIrT6oNYfCIRfCIPQiSJIA9CHomFIA9CGYmFIA8gDiAQhYMgDiAQg4V8IBcgW3wgESBZfCJbIFogE4WDIBOFfCBbQjKJIFtCLomFIFtCF4mFfEK+38GrlODWwRJ8Ihd8IllCJIkgWUIeiYUgWUIZiYUgWSAPIA6FgyAPIA6DhXwgFiATfCAXIA18IhMgWyBahYMgWoV8IBNCMokgE0IuiYUgE0IXiYV8Qozlkvfkt+GYJHwiF3wiDUIkiSANQh6JhSANQhmJhSANIFkgD4WDIFkgD4OFfCAVIFp8IBcgEHwiWiATIFuFgyBbhXwgWkIyiSBaQi6JhSBaQheJhXxC4un+r724n4bVAHwiFXwiEEIkiSAQQh6JhSAQQhmJhSAQIA0gWYWDIA0gWYOFfCAcIFt8IBUgDnwiWyBaIBOFgyAThXwgW0IyiSBbQi6JhSBbQheJhXxC75Luk8+ul9/yAHwiFXwiDkIkiSAOQh6JhSAOQhmJhSAOIBAgDYWDIBAgDYOFfCAbIBN8IBUgD3wiEyBbIFqFgyBahXwgE0IyiSATQi6JhSATQheJhXxCsa3a2OO/rO+Af3wiFXwiD0IkiSAPQh6JhSAPQhmJhSAPIA4gEIWDIA4gEIOFfCAaIFp8IBUgWXwiWiATIFuFgyBbhXwgWkIyiSBaQi6JhSBaQheJhXxCtaScrvLUge6bf3wiFXwiWUIkiSBZQh6JhSBZQhmJhSBZIA8gDoWDIA8gDoOFfCAZIFt8IBUgDXwiWyBaIBOFgyAThXwgW0IyiSBbQi6JhSBbQheJhXxClM2k+8yu/M1BfCIVfCINQiSJIA1CHomFIA1CGYmFIA0gWSAPhYMgWSAPg4V8ICAgE3wgFSAQfCITIFsgWoWDIFqFfCATQjKJIBNCLomFIBNCF4mFfELSlcX3mbjazWR8IhV8IhBCJIkgEEIeiYUgEEIZiYUgECANIFmFgyANIFmDhXwgHyBafCAVIA58IlogEyBbhYMgW4V8IFpCMokgWkIuiYUgWkIXiYV8QuPLvMLj8JHfb3wiFXwiDkIkiSAOQh6JhSAOQhmJhSAOIBAgDYWDIBAgDYOFfCAeIFt8IBUgD3wiWyBaIBOFgyAThXwgW0IyiSBbQi6JhSBbQheJhXxCtauz3Oi45+APfCIVfCIPQiSJIA9CHomFIA9CGYmFIA8gDiAQhYMgDiAQg4V8IB0gE3wgFSBZfCITIFsgWoWDIFqFfCATQjKJIBNCLomFIBNCF4mFfELluLK9x7mohiR8IhV8IllCJIkgWUIeiYUgWUIZiYUgWSAPIA6FgyAPIA6DhXwgJCBafCAVIA18IlogEyBbhYMgW4V8IFpCMokgWkIuiYUgWkIXiYV8QvWErMn1jcv0LXwiFXwiDUIkiSANQh6JhSANQhmJhSANIFkgD4WDIFkgD4OFfCAjIFt8IBUgEHwiWyBaIBOFgyAThXwgW0IyiSBbQi6JhSBbQheJhXxCg8mb9aaVobrKAHwiFXwiEEIkiSAQQh6JhSAQQhmJhSAQIA0gWYWDIA0gWYOFfCAiIBN8IBUgDnwiEyBbIFqFgyBahXwgE0IyiSATQi6JhSATQheJhXxC1PeH6su7qtjcAHwiFXwiDkIkiSAOQh6JhSAOQhmJhSAOIBAgDYWDIBAgDYOFfCAhIFp8IBUgD3wiWiATIFuFgyBbhXwgWkIyiSBaQi6JhSBaQheJhXxCtafFmKib4vz2AHwiFXwiD0IkiSAPQh6JhSAPQhmJhSAPIA4gEIWDIA4gEIOFfCAoIFt8IBUgWXwiWyBaIBOFgyAThXwgW0IyiSBbQi6JhSBbQheJhXxCq7+b866qlJ+Yf3wiFXwiWUIkiSBZQh6JhSBZQhmJhSBZIA8gDoWDIA8gDoOFfCAnIBN8IBUgDXwiEyBbIFqFgyBahXwgE0IyiSATQi6JhSATQheJhXxCkOTQ7dLN8Ziof3wiFXwiDUIkiSANQh6JhSANQhmJhSANIFkgD4WDIFkgD4OFfCAmIFp8IBUgEHwiWiATIFuFgyBbhXwgWkIyiSBaQi6JhSBaQheJhXxCv8Lsx4n5yYGwf3wiFXwiEEIkiSAQQh6JhSAQQhmJhSAQIA0gWYWDIA0gWYOFfCAlIFt8IBUgDnwiWyBaIBOFgyAThXwgW0IyiSBbQi6JhSBbQheJhXxC5J289/v436y/f3wiFXwiDkIkiSAOQh6JhSAOQhmJhSAOIBAgDYWDIBAgDYOFfCAsIBN8IBUgD3wiEyBbIFqFgyBahXwgE0IyiSATQi6JhSATQheJhXxCwp+i7bP+gvBGfCIVfCIPQiSJIA9CHomFIA9CGYmFIA8gDiAQhYMgDiAQg4V8ICsgWnwgFSBZfCJaIBMgW4WDIFuFfCBaQjKJIFpCLomFIFpCF4mFfEKlzqqY+ajk01V8IhV8IllCJIkgWUIeiYUgWUIZiYUgWSAPIA6FgyAPIA6DhXwgKiBbfCAVIA18IlsgWiAThYMgE4V8IFtCMokgW0IuiYUgW0IXiYV8Qu+EjoCe6pjlBnwiFXwiDUIkiSANQh6JhSANQhmJhSANIFkgD4WDIFkgD4OFfCApIBN8IBUgEHwiEyBbIFqFgyBahXwgE0IyiSATQi6JhSATQheJhXxC8Ny50PCsypQUfCIVfCIQQiSJIBBCHomFIBBCGYmFIBAgDSBZhYMgDSBZg4V8IDAgWnwgFSAOfCJaIBMgW4WDIFuFfCBaQjKJIFpCLomFIFpCF4mFfEL838i21NDC2yd8IhV8Ig5CJIkgDkIeiYUgDkIZiYUgDiAQIA2FgyAQIA2DhXwgLyBbfCAVIA98IlsgWiAThYMgE4V8IFtCMokgW0IuiYUgW0IXiYV8QqaSm+GFp8iNLnwiFXwiD0IkiSAPQh6JhSAPQhmJhSAPIA4gEIWDIA4gEIOFfCAuIBN8IBUgWXwiEyBbIFqFgyBahXwgE0IyiSATQi6JhSATQheJhXxC7dWQ1sW/m5bNAHwiFXwiWUIkiSBZQh6JhSBZQhmJhSBZIA8gDoWDIA8gDoOFfCAtIFp8IBUgDXwiWiATIFuFgyBbhXwgWkIyiSBaQi6JhSBaQheJhXxC3+fW7Lmig5zTAHwiFXwiDUIkiSANQh6JhSANQhmJhSANIFkgD4WDIFkgD4OFfCA0IFt8IBUgEHwiWyBaIBOFgyAThXwgW0IyiSBbQi6JhSBbQheJhXxC3se93cjqnIXlAHwiFXwiEEIkiSAQQh6JhSAQQhmJhSAQIA0gWYWDIA0gWYOFfCAzIBN8IBUgDnwiEyBbIFqFgyBahXwgE0IyiSATQi6JhSATQheJhXxCqOXe47PXgrX2AHwiFXwiDkIkiSAOQh6JhSAOQhmJhSAOIBAgDYWDIBAgDYOFfCAyIFp8IBUgD3wiWiATIFuFgyBbhXwgWkIyiSBaQi6JhSBaQheJhXxC5t22v+SlsuGBf3wiFXwiD0IkiSAPQh6JhSAPQhmJhSAPIA4gEIWDIA4gEIOFfCAxIFt8IBUgWXwiWyBaIBOFgyAThXwgW0IyiSBbQi6JhSBbQheJhXxCu+qIpNGQi7mSf3wiFXwiWUIkiSBZQh6JhSBZQhmJhSBZIA8gDoWDIA8gDoOFfCA4IBN8IBUgDXwiEyBbIFqFgyBahXwgE0IyiSATQi6JhSATQheJhXxC5IbE55SU+t+if3wiFXwiDUIkiSANQh6JhSANQhmJhSANIFkgD4WDIFkgD4OFfCA3IFp8IBUgEHwiWiATIFuFgyBbhXwgWkIyiSBaQi6JhSBaQheJhXxCgeCI4rvJmY2of3wiFXwiEEIkiSAQQh6JhSAQQhmJhSAQIA0gWYWDIA0gWYOFfCA2IFt8IBUgDnwiWyBaIBOFgyAThXwgW0IyiSBbQi6JhSBbQheJhXxCka/ih43u4qVCfCIVfCIOQiSJIA5CHomFIA5CGYmFIA4gECANhYMgECANg4V8IDUgE3wgFSAPfCITIFsgWoWDIFqFfCATQjKJIBNCLomFIBNCF4mFfEKw/NKysLSUtkd8IhV8Ig9CJIkgD0IeiYUgD0IZiYUgDyAOIBCFgyAOIBCDhXwgPCBafCAVIFl8IlogEyBbhYMgW4V8IFpCMokgWkIuiYUgWkIXiYV8Qpikvbedg7rJUXwiFXwiWUIkiSBZQh6JhSBZQhmJhSBZIA8gDoWDIA8gDoOFfCA7IFt8IBUgDXwiWyBaIBOFgyAThXwgW0IyiSBbQi6JhSBbQheJhXxCkNKWq8XEwcxWfCIVfCINQiSJIA1CHomFIA1CGYmFIA0gWSAPhYMgWSAPg4V8IDogE3wgFSAQfCITIFsgWoWDIFqFfCATQjKJIBNCLomFIBNCF4mFfEKqwMS71bCNh3R8IhV8IhBCJIkgEEIeiYUgEEIZiYUgECANIFmFgyANIFmDhXwgOSBafCAVIA58IlogEyBbhYMgW4V8IFpCMokgWkIuiYUgWkIXiYV8Qrij75WDjqi1EHwiFXwiDkIkiSAOQh6JhSAOQhmJhSAOIBAgDYWDIBAgDYOFfCBAIFt8IBUgD3wiWyBaIBOFgyAThXwgW0IyiSBbQi6JhSBbQheJhXxCyKHLxuuisNIZfCIVfCIPQiSJIA9CHomFIA9CGYmFIA8gDiAQhYMgDiAQg4V8ID8gE3wgFSBZfCITIFsgWoWDIFqFfCATQjKJIBNCLomFIBNCF4mFfELT1oaKhYHbmx58IhV8IllCJIkgWUIeiYUgWUIZiYUgWSAPIA6FgyAPIA6DhXwgPiBafCAVIA18IlogEyBbhYMgW4V8IFpCMokgWkIuiYUgWkIXiYV8QpnXu/zN6Z2kJ3wiFXwiDUIkiSANQh6JhSANQhmJhSANIFkgD4WDIFkgD4OFfCA9IFt8IBUgEHwiWyBaIBOFgyAThXwgW0IyiSBbQi6JhSBbQheJhXxCqJHtjN6Wr9g0fCIVfCIQQiSJIBBCHomFIBBCGYmFIBAgDSBZhYMgDSBZg4V8IEQgE3wgFSAOfCITIFsgWoWDIFqFfCATQjKJIBNCLomFIBNCF4mFfELjtKWuvJaDjjl8IhV8Ig5CJIkgDkIeiYUgDkIZiYUgDiAQIA2FgyAQIA2DhXwgQyBafCAVIA98IlogEyBbhYMgW4V8IFpCMokgWkIuiYUgWkIXiYV8QsuVhpquyarszgB8IhV8Ig9CJIkgD0IeiYUgD0IZiYUgDyAOIBCFgyAOIBCDhXwgQiBbfCAVIFl8IlsgWiAThYMgE4V8IFtCMokgW0IuiYUgW0IXiYV8QvPGj7v3ybLO2wB8IhV8IllCJIkgWUIeiYUgWUIZiYUgWSAPIA6FgyAPIA6DhXwgQSATfCAVIA18IhMgWyBahYMgWoV8IBNCMokgE0IuiYUgE0IXiYV8QqPxyrW9/puX6AB8IhV8Ig1CJIkgDUIeiYUgDUIZiYUgDSBZIA+FgyBZIA+DhXwgSCBafCAVIBB8IlogEyBbhYMgW4V8IFpCMokgWkIuiYUgWkIXiYV8Qvzlvu/l3eDH9AB8IhV8IhBCJIkgEEIeiYUgEEIZiYUgECANIFmFgyANIFmDhXwgRyBbfCAVIA58IlsgWiAThYMgE4V8IFtCMokgW0IuiYUgW0IXiYV8QuDe3Jj07djS+AB8IhV8Ig5CJIkgDkIeiYUgDkIZiYUgDiAQIA2FgyAQIA2DhXwgRiATfCAVIA98IhMgWyBahYMgWoV8IBNCMokgE0IuiYUgE0IXiYV8QvLWwo/Kgp7khH98IhV8Ig9CJIkgD0IeiYUgD0IZiYUgDyAOIBCFgyAOIBCDhXwgRSBafCAVIFl8IlogEyBbhYMgW4V8IFpCMokgWkIuiYUgWkIXiYV8QuzzkNOBwcDjjH98IhV8IllCJIkgWUIeiYUgWUIZiYUgWSAPIA6FgyAPIA6DhXwgTCBbfCAVIA18IlsgWiAThYMgE4V8IFtCMokgW0IuiYUgW0IXiYV8Qqi8jJui/7/fkH98IhV8Ig1CJIkgDUIeiYUgDUIZiYUgDSBZIA+FgyBZIA+DhXwgSyATfCAVIBB8IhMgWyBahYMgWoV8IBNCMokgE0IuiYUgE0IXiYV8Qun7ivS9nZuopH98IhV8IhBCJIkgEEIeiYUgEEIZiYUgECANIFmFgyANIFmDhXwgSiBafCAVIA58IlogEyBbhYMgW4V8IFpCMokgWkIuiYUgWkIXiYV8QpXymZb7/uj8vn98IhV8Ig5CJIkgDkIeiYUgDkIZiYUgDiAQIA2FgyAQIA2DhXwgSSBbfCAVIA98IlsgWiAThYMgE4V8IFtCMokgW0IuiYUgW0IXiYV8QqumyZuunt64RnwiFXwiD0IkiSAPQh6JhSAPQhmJhSAPIA4gEIWDIA4gEIOFfCBQIBN8IBUgWXwiEyBbIFqFgyBahXwgE0IyiSATQi6JhSATQheJhXxCnMOZ0e7Zz5NKfCIVfCJZQiSJIFlCHomFIFlCGYmFIFkgDyAOhYMgDyAOg4V8IE8gWnwgFSANfCJaIBMgW4WDIFuFfCBaQjKJIFpCLomFIFpCF4mFfEKHhIOO8piuw1F8IhV8Ig1CJIkgDUIeiYUgDUIZiYUgDSBZIA+FgyBZIA+DhXwgTiBbfCAVIBB8IlsgWiAThYMgE4V8IFtCMokgW0IuiYUgW0IXiYV8Qp7Wg+/sup/tanwiFXwiEEIkiSAQQh6JhSAQQhmJhSAQIA0gWYWDIA0gWYOFfCBNIBN8IBUgDnwiEyBbIFqFgyBahXwgE0IyiSATQi6JhSATQheJhXxC+KK78/7v0751fCIVfCIOQiSJIA5CHomFIA5CGYmFIA4gECANhYMgECANg4V8IFQgWnwgFSAPfCJaIBMgW4WDIFuFfCBaQjKJIFpCLomFIFpCF4mFfEK6392Qp/WZ+AZ8IhV8Ig9CJIkgD0IeiYUgD0IZiYUgDyAOIBCFgyAOIBCDhXwgUyBbfCAVIFl8IlsgWiAThYMgE4V8IFtCMokgW0IuiYUgW0IXiYV8QqaxopbauN+xCnwiFXwiWUIkiSBZQh6JhSBZQhmJhSBZIA8gDoWDIA8gDoOFfCBSIBN8IBUgDXwiEyBbIFqFgyBahXwgE0IyiSATQi6JhSATQheJhXxCrpvk98uA5p8RfCIVfCINQiSJIA1CHomFIA1CGYmFIA0gWSAPhYMgWSAPg4V8IFEgWnwgFSAQfCJaIBMgW4WDIFuFfCBaQjKJIFpCLomFIFpCF4mFfEKbjvGY0ebCuBt8IhV8IhBCJIkgEEIeiYUgEEIZiYUgECANIFmFgyANIFmDhXwgWCBbfCAVIA58IlsgWiAThYMgE4V8IFtCMokgW0IuiYUgW0IXiYV8QoT7kZjS/t3tKHwiFXwiDkIkiSAOQh6JhSAOQhmJhSAOIBAgDYWDIBAgDYOFfCBXIBN8IBUgD3wiEyBbIFqFgyBahXwgE0IyiSATQi6JhSATQheJhXxCk8mchrTvquUyfCIVfCIPQiSJIA9CHomFIA9CGYmFIA8gDiAQhYMgDiAQg4V8IFYgWnwgFSBZfCJaIBMgW4WDIFuFfCBaQjKJIFpCLomFIFpCF4mFfEK8/aauocGvzzx8IhV8IllCJIkgWUIeiYUgWUIZiYUgWSAPIA6FgyAPIA6DhXwgVSBbfCAVIA18IlsgWiAThYMgE4V8IFtCMokgW0IuiYUgW0IXiYV8QsyawODJ+NmOwwB8IhV8Ig1CJIkgDUIeiYUgDUIZiYUgDSBZIA+FgyBZIA+DhXwgAykDqAIgE3wgFSAQfCITIFsgWoWDIFqFfCATQjKJIBNCLomFIBNCF4mFfEK2hfnZ7Jf14swAfCIVfCIQQiSJIBBCHomFIBBCGYmFIBAgDSBZhYMgDSBZg4V8IAMpA6ACIFp8IBUgDnwiDiATIFuFgyBbhXwgDkIyiSAOQi6JhSAOQheJhXxCqvyV48+zyr/ZAHwiFXwiWkIkiSBaQh6JhSBaQhmJhSBaIBAgDYWDIBAgDYOFfCADKQOIAiBbfCAVIA98Ig8gDiAThYMgE4V8IA9CMokgD0IuiYUgD0IXiYV8Quz129az9dvl3wB8IhV8IlsgWiAQhYMgWiAQg4UgC3wgW0IkiSBbQh6JhSBbQhmJhXwgAykDgAIgE3wgFSBZfCJZIA8gDoWDIA6FfCBZQjKJIFlCLomFIFlCF4mFfEKXsJ3SxLGGouwAfCITfCELIFsgCnwhCiANIAd8IBN8IQcgWiAJfCEJIFkgBnwhBiAQIAh8IQggDyAFfCEFIA4gBHwhBCABQYABaiIBIAxHDQALCyAAIAQ3AzggACAFNwMwIAAgBjcDKCAAIAc3AyAgACAINwMYIAAgCTcDECAAIAo3AwggACALNwMAIANBsAJqJICAgIAAC30BAn4gACADKQMAIAEpAwAiBXwgAikDCCIGQj+JIAZCOImFIAZCB4iFfCAEKQMAIgZCLYkgBkIDiYUgBkIGiIV8NwMAIAAgBUI/iSAFQjiJhSAFQgeIhSABKQMIfCADKQMIfCAEKQMIIgVCLYkgBUIDiYUgBUIGiIV8NwMICxIAIAFB0NXAgABBAhD4hICAAAtGAQF/I4CAgIAAQRBrIgIkgICAgAAgAiAANgIMIAFB5NXAgABBESACQQxqQdTVwIAAEPSEgIAAIQAgAkEQaiSAgICAACAAC+4FAQp/I4CAgIAAQYABayICJICAgIAAIAIgATUCJDcDeCACIAE1AiA3A3AgAiABNQIcNwNoIAIgATUCGDcDYCACIAE1AhQ3A1ggAiABNQIQNwNQIAIgATUCDDcDSCACIAE1Agg3A0AgAiABNQIENwM4IAIgATUCADcDMCACQQhqIAJBMGoQgIOAgAAgACACKAIIIgFBE2pBGnYgAigCDCIDakEZdiACKAIQIgRqQRp2IAIoAhQiBWpBGXYgAigCGCIGakEadiACKAIcIgdqQRl2IAIoAiAiCGpBGnYgAigCJCIJakEZdiACKAIoIgpqQRp2IAIoAiwiC2pBGXZBE2wgAWoiAToAACAAIAFBEHY6AAIgACABQQh2OgABIAAgAyABQRp2aiIDQQ52OgAFIAAgA0EGdjoABCAAIANBAnQgAUEYdkEDcXI6AAMgACAEIANBGXZqIgFBDXY6AAggACABQQV2OgAHIAAgAUEDdCADQYCAgA5xQRZ2cjoABiAAIAUgAUEadmoiA0ELdjoACyAAIANBA3Y6AAogACADQQV0IAFBgICAH3FBFXZyOgAJIAAgBiADQRl2aiIBQRJ2OgAPIAAgAUEKdjoADiAAIAFBAnY6AA0gACAHIAFBGnZqIgQ6ABAgACABQQZ0IANBgIDgD3FBE3ZyOgAMIAAgBEEQdjoAEiAAIARBCHY6ABEgACAIIARBGXZqIgFBD3Y6ABUgACABQQd2OgAUIAAgAUEBdCAEQRh2QQFxcjoAEyAAIAkgAUEadmoiA0ENdjoAGCAAIANBBXY6ABcgACADQQN0IAFBgICAHHFBF3ZyOgAWIAAgCiADQRl2aiIBQQx2OgAbIAAgAUEEdjoAGiAAIAFBBHQgA0GAgIAPcUEVdnI6ABkgACALIAFBGnZqIgNBCnY6AB4gACADQQJ2OgAdIAAgA0GAgPAPcUESdjoAHyAAIANBBnQgAUGAgMAfcUEUdnI6ABwgAkGAAWokgICAgAALvAcaAn8BfgF/AX4BfwF+AX8BfgF/AX4BfwF+AX8BfgF/An4BfwF+AX8CfgF/An4BfwJ+AX8KfiOAgICAAEHQAGsiAySAgICAACADIAEoAgwiBK0iBSACKAIYIgatIgd+IAEoAgQiCK0iCSACKAIgIgqtIgt+fCABKAIUIgytIg0gAigCECIOrSIPfnwgASgCHCIQrSIRIAIoAggiEq0iE358IAE1AgAiFCACKAIkIhWtfnwgAjUCACIWIAEoAiQiF60iGH58IAE1AggiGSACKAIcIhqtIht+fCABNQIQIhwgAigCFCIdrSIefnwgATUCGCIfIAIoAgwiIK0iIX58IAE1AiAiIiACKAIEIgKtIiN+fDcDSCADIAUgD34gCSAHfnwgDSATfnwgGCAKQRNsrSIkfnwgFCAbfnwgFiARfnwgGSAefnwgHCAhfnwgHyAjfnwgIiAVQRNsrSIlfnw3AzggAyAFIBN+IAkgD358IBEgJH58IBggBkETbK0iJn58IBQgHn58IBYgDX58IBkgIX58IBwgI358IB8gJX58ICIgGkETbK0iJ358NwMoIAMgBEEBdK0iKCAefiAIQQF0rSIpIBt+fCAMQQF0rSIbICF+fCAQQQF0rSIqICN+fCAUIAt+fCAXQQF0rSILICV+fCAZIAd+fCAcIA9+fCAfIBN+fCAiIBZ+fDcDQCADICggIX4gKSAefnwgGyAjfnwgKiAlfnwgFCAHfnwgCyAnfnwgGSAPfnwgHCATfnwgHyAWfnwgIiAkfnw3AzAgAyAoICN+ICkgIX58IBsgJX58ICogJ358IBQgD358IAsgHUETbK0iD358IBkgE358IBwgFn58IB8gJH58ICIgJn58NwMgIAMgDSAkfiAJIBN+fCARICZ+fCAYIA5BE2ytIh5+fCAUICF+fCAWIAV+fCAZICN+fCAcICV+fCAfICd+fCAiIA9+fDcDGCADICggJX4gKSAjfnwgGyAnfnwgKiAPfnwgFCATfnwgCyAgQRNsrSITfnwgGSAWfnwgHCAkfnwgHyAmfnwgIiAefnw3AxAgAyANICZ+IAUgJH58IBEgHn58IBggEkETbK0iIX58IBQgI358IBYgCX58IBkgJX58IBwgJ358IB8gD358ICIgE358NwMIIAMgKCAnfiApICV+fCAbIA9+fCAqIBN+fCALIAJBE2ytfnwgFiAUfnwgGSAkfnwgHCAmfnwgHyAefnwgIiAhfnw3AwAgACADEICDgIAAIANB0ABqJICAgIAAC/0BAQF/IAAgASgCACAAKAIAIgNzQQAgAkH/AXFrIgJxIANzNgIAIAAgASgCBCAAKAIEIgNzIAJxIANzNgIEIAAgASgCCCAAKAIIIgNzIAJxIANzNgIIIAAgASgCDCAAKAIMIgNzIAJxIANzNgIMIAAgASgCECAAKAIQIgNzIAJxIANzNgIQIAAgASgCFCAAKAIUIgNzIAJxIANzNgIUIAAgASgCGCAAKAIYIgNzIAJxIANzNgIYIAAgASgCHCAAKAIcIgNzIAJxIANzNgIcIAAgASgCICAAKAIgIgNzIAJxIANzNgIgIAAgASgCJCAAKAIkIgFzIAJxIAFzNgIkC1UBAX8jgICAgABBgAFrIgIkgICAgAAgAkEIaiABEIGDgIAAIAJB2ABqIAJBCGpBBRCCg4CAACAAIAJB2ABqIAJBMGoQ+4KAgAAgAkGAAWokgICAgAAL7gQBAn8jgICAgABBwANrIgMkgICAgAAgA0GgAmogAhD/goCAACADQfgBaiADQaACahCAg4CAACADQQhqIANB+AFqIAIQ+4KAgAAgA0GgAmogA0EIahD/goCAACADQfgBaiADQaACahCAg4CAACADQTBqIANB+AFqIAIQ+4KAgAAgA0HYAGogASADQQhqEPuCgIAAIANBqAFqIAEgA0EwahD7goCAACADQaACaiADQagBahCBg4CAACADQfgBaiADQaACakECEIKDgIAAIANBgAFqIANBqAFqIANB+AFqEPuCgIAAIANB0AFqIANB2ABqIANBgAFqEPuCgIAAIANBoAJqIANB0AFqEP+CgIAAIANB+AFqIANBoAJqEICDgIAAIANBqAFqIAIgA0H4AWoQ+4KAgAAgA0GoAWogARCDg4CAACEEIANB8AJqIAFBKPwKAAAgA0HwAmoQhIOAgAAgA0GoAWogA0HwAmoQg4OAgAAhAiADQZgDaiABQSj8CgAAIANBmANqEISDgIAAIANBoAJqIANBmANqQfjVwIAAEPuCgIAAIANBqAFqIANBoAJqEIODgIAAIQEgA0H4AWpB+NXAgAAgA0HQAWoQ+4KAgAAgA0HQAWogA0H4AWogASACchCOg4CAABD8goCAACADQaACaiADQdABahD6goCAACADLQCgAkEBcRCOg4CAACEBIANBoAJqIANB0AFqQSj8CgAAIANBoAJqEISDgIAAIANB0AFqIANBoAJqIAEQ/IKAgAAgACACIARyEI6DgIAAOgAAIABBBGogA0HQAWpBKPwKAAAgA0HAA2okgICAgAALzQQSAX8BfgF/AX4BfwF+AX8BfgF/AX4BfwF+AX8BfgF/AX4Bfwx+IAAgASgCDCICrSIDIAEoAgAiBEEBdK0iBX4gASgCBCIGQQF0rSIHIAEoAggiCK0iCX58IAEoAiAiCkETbK0iCyABKAIUIgxBAXStIg1+fCABKAIkIg5BE2ytIg8gASgCECIQrSIRfiABKAIcIhJBE2ytIhMgASgCGCIBrSIUfnxCAYZ8NwMYIAAgAUETbK0iFSANfiAFIAatIhZ+fCALIAJBAXStIhd+fCAPIAl+IBMgEX58QgGGfDcDCCAAIBQgF34gEEEBdK0iGCAMrSIZfnwgEq0iGiAIQQF0rSIbfnwgCq0iHCAHfnwgDq0iHSAFfnw3A0ggACAZIBt+IBcgEX58IBQgB358IBogBX58IBwgD35CAYZ8NwM4IAAgESAHfiAbIAN+fCAZIAV+fCALIBJBAXStIh5+fCAUIA9+QgGGfDcDKCAAIBcgB34gCSAJfnwgESAFfnwgCyABQQF0rX58IA8gDX4gEyAafnxCAYZ8NwMgIAAgCSAFfiAHIBZ+fCAVIBR+fCALIBh+fCAPIBd+IBMgDX58QgGGfDcDECAAIBUgGH4gBK0iCSAJfnwgCyAbfnwgEyAXfiAMQRNsrSAZfnwgDyAHfnxCAYZ8NwMAIAAgFCAbfiARIBF+fCANIBd+fCAeIAd+fCAcIAV+fCAdIA9+QgGGfDcDQCAAIBcgA34gESAbfnwgDSAHfnwgFCAFfnwgCyAcfnwgHiAPfkIBhnw3AzALmwIBBn4gACABKQMwIAEpAyggASkDICICQhqIfCIDQhmIfCIEp0H///8fcTYCGCAAIAEpAxAgASkDCCABKQMAIgVCGoh8IgZCGYh8IgenQf///x9xNgIIIAAgASkDOCAEQhqIfCIEp0H///8PcTYCHCAAIAEpAxggB0IaiHwiB6dB////D3E2AgwgACAEQhmIIAEpA0B8IgSnQf///x9xNgIgIAAgB0IZiCACQv///x+DfCICQhqIIANC////D4N8PgIUIAAgAqdB////H3E2AhAgACAEQhqIIAEpA0h8IgKnQf///w9xNgIkIAAgAkIZiEITfiAFQv///x+DfCICQhqIIAZC////D4N8PgIEIAAgAqdB////H3E2AgALpgQBAX8jgICAgABBoAZrIgIkgICAgAAgAkHQBWogARD/goCAACACIAJB0AVqEICDgIAAIAJB0AVqIAIQ/4KAgAAgAkGoBWogAkHQBWoQgIOAgAAgAkHQBWogAkGoBWoQ/4KAgAAgAkEoaiACQdAFahCAg4CAACACQdAAaiABIAJBKGoQ+4KAgAAgAkH4AGogAiACQdAAahD7goCAACACQdAFaiACQfgAahD/goCAACACQaABaiACQdAFahCAg4CAACACQcgBaiACQdAAaiACQaABahD7goCAACACQfABaiACQcgBakEFEIKDgIAAIAJBmAJqIAJB8AFqIAJByAFqEPuCgIAAIAJBwAJqIAJBmAJqQQoQgoOAgAAgAkHoAmogAkHAAmogAkGYAmoQ+4KAgAAgAkGQA2ogAkHoAmpBFBCCg4CAACACQbgDaiACQZADaiACQegCahD7goCAACACQeADaiACQbgDakEKEIKDgIAAIAJBiARqIAJB4ANqIAJBmAJqEPuCgIAAIAJBsARqIAJBiARqQTIQgoOAgAAgAkHYBGogAkGwBGogAkGIBGoQ+4KAgAAgAkGABWogAkHYBGpB5AAQgoOAgAAgAkGoBWogAkGABWogAkHYBGoQ+4KAgAAgAkHQBWogAkGoBWpBMhCCg4CAACAAIAJB0AVqIAJBiARqEPuCgIAAIABBKGogAkH4AGpBKPwKAAAgAkGgBmokgICAgAALiQEBAX8jgICAgABBgAFrIgMkgICAgAAgA0EwaiABEP+CgIAAIANBCGogA0EwahCAg4CAAAJAIAJBAkkNACACQX9qIQIDQCADQTBqIANBCGoQ/4KAgAAgA0EIaiADQTBqEICDgIAAIAJBf2oiAg0ACwsgACADQQhqQSj8CgAAIANBgAFqJICAgIAAC4cBAQJ/I4CAgIAAQcAAayICJICAgIAAIAIgABD6goCAACACQSBqIAEQ+oKAgABBASEBQQAhAANAIAJBIGogAGotAAAgAiAAai0AAHMiA0EAIANrcsBBf0oQjoOAgAAgAXEhASAAQQFqIgBBIEcNAAsgARCOg4CAACEAIAJBwABqJICAgIAAIAAL9QEBAX8jgICAgABBgAFrIgEkgICAgAAgAUHw////ASAAKAIka603A1AgAUHw////AyAAKAIga603A0ggAUHw////ASAAKAIca603A0AgAUHw////AyAAKAIYa603AzggAUHw////ASAAKAIUa603AzAgAUHw////AyAAKAIQa603AyggAUHw////ASAAKAIMa603AyAgAUHw////AyAAKAIIa603AxggAUHw////ASAAKAIEa603AxAgAUHQ/f//AyAAKAIAa603AwggAUHYAGogAUEIahCAg4CAACAAIAFB2ABqQSj8CgAAIAFBgAFqJICAgIAAC+UCAQZ/I4CAgIAAQSBrIgJCADcDGCACQgA3AxAgAkIANwMIIAJCADcDAEEAIQMDQCACIANBAnRqIgQoAgAhBSABIQZBACEHA0AgBi0AACAHdCAFciEFIAZBAWohBiAHQQhqIgdBIEcNAAsgBCAFNgIAIAFBBGohASADQQFqIgNBCEcNAAsgACACKAIcIgZBCHY2AiAgACACKAIAIgdB/////wFxNgIAIAAgBkEVdCACKAIYIgZBC3ZyQf////8BcTYCHCAAIAZBEnQgAigCFCIGQQ52ckH/////AXE2AhggACAGQQ90IAIoAhAiBkERdnJB/////wFxNgIUIAAgBkEMdCACKAIMIgZBFHZyQf////8BcTYCECAAIAZBCXQgAigCCCIGQRd2ckH/////AXE2AgwgACAGQQZ0IAIoAgQiBkEadnJB/////wFxNgIIIAAgBkEDdCAHQR12ckH/////AXE2AgQLhAwSAn8BfgF/A34BfwF+AX8EfgF/AX4BfwF+AX8BfgF/BH4BfxR+I4CAgIAAQTBrIgMkgICAgAAgAyACKAIAIgStIgUgASgCACIGrSIHfiIIQpv80ZIBfkL/////AYMiCULSscwEfiABKAIEIgqtIgsgBX4gAigCBCIMrSINIAd+fCIOfCAJQu2n1+cBfiAIfEIdiHwiD0Kb/NGSAX5C/////wGDIhBCFIYgAigCDCIRrSISIAt+IAEoAggiE60iFCACKAIIIhWtIhZ+fCABKAIMIhetIhggDX58IAI1AhAiGSAHfnwgATUCECIaIAV+fCIbfSABKAIUIhwgBmqtIh0gGX58IAIoAhQiBiAEaq0iHiAafnwgASgCHCIEIBNqrSIfIAIoAhwiEyAVaq0iIH58IAIoAiAiFSARaq0iISABKAIYIhEgCmqtIiJ+fCABKAIgIgEgF2qtIiMgAigCGCICIAxqrSIkfnwgFa0iJSARrSImfiAErSInIBOtIih+fCABrSIpIAKtIip+fCIrfSAQQs0CfiAIfSAYIBZ+IBIgFH58IBkgC358IBogDX58IAatIiwgHK0iLX59Ii58IB4gHX58IBYgB34gCyANfnwgFCAFfnwiLyAJQpbrnO8BfnwgEELSscwEfnwgEELtp9fnAX4gD3xCHYh8Ig9Cm/zRkgF+Qv////8BgyIIQsX6zu8BfnwgFCANfiAWIAt+fCASIAd+fCAYIAV+fCIwIAlCxfrO7wF+fCAQQpbrnO8BfnwgCELSscwEfnwgCELtp9fnAX4gD3xCHYh8IgdCm/zRkgF+Qv////8BgyIFQpbrnO8BfnwgEELF+s7vAX4gCULNAn58IBt8IAhCluuc7wF+fCAFQtKxzAR+fCAFQu2n1+cBfiAHfEIdiHwiB0Kb/NGSAX5C/////wGDIhBC0rHMBH58IBBC7afX5wF+IAd8Qh2IfCILQpv80ZIBfkL/////AYMiB0LNAn58ICQgHX4gDn0gIiAefnwgGSAUfiAYIBJ+fCAaIBZ+fCAmICx+ICogLX58fSIUfCAIQs0CfnwgBULF+s7vAX58IBBCluuc7wF+fCAHQtKxzAR+fCAHQu2n1+cBfiALfEIdiHwiDUKb/NGSAX5C/////wGDIgtCxfrO7wF+fCAiICR+IC99ICAgHX58IB8gHn58IBogEn4gGSAYfnwgKCAtfiAmICp+fCAnICx+fH0iEnwgBULNAn58IBBCxfrO7wF+fCAHQpbrnO8BfnwgC0LSscwEfnwgC0Ltp9fnAX4gDXxCHYh8IhZCm/zRkgF+Qv////8BgyINQpbrnO8BfnwgCUIUhiAwfSAaIBl+fCAgICJ+fCAfICR+fCAhIB1+fCAjIB5+fCAnICp+ICggJn58ICUgLX58ICkgLH58Ihh9IBBCzQJ+fCAHQsX6zu8BfnwgC0KW65zvAX58IA1C0rHMBH58IA1C7afX5wF+IBZ8Qh2IfCIWQpv80ZIBfkL/////AYMiCULSscwEfnwgCULtp9fnAX4gFnxCHYh8IhanQf////8BcTYCDCADICQgGn4gLn0gIiAZfnwgCEIUhnwgISAffnwgIyAgfnwgKSAofiAlICd+fCIIfSALQs0CfnwgDULF+s7vAX58IAlCluuc7wF+fCAWQh2IfCIWp0H/////AXE2AhAgAyAgIBp+IB8gGX58IBQgKSAlfiIdfH0gIyAhfnwgBUIUhnwgDULNAn58IAlCxfrO7wF+fCAWQh2IfCIFp0H/////AXE2AhQgAyAjIBl+ICEgGn58IBJ9IBBCFIZ8IAlCzQJ+fCAFQh2IfCIZp0H/////AXE2AhggAyAHQhSGIBh8IBlCHYh8IhmnQf////8BcTYCHCADIAtCFIYgK3wgGUIdiHwiGadB/////wFxNgIgIAMgDUIUhiAIfCAZQh2IfCIZp0H/////AXE2AiQgAyAJQhSGIB18IBlCHYh8IhlCHYg+AiwgAyAZp0H/////AXE2AiggACADQQxqQejWwIAAEIeDgIAAIANBMGokgICAgAALxQEBBH9BACEDI4CAgIAAQTBrIgRBCGpBAEEk/AsAQQAhBQNAIARBCGogA2ogASADaigCACAFQR91aiACIANqKAIAayIFQf////8BcTYCACADQQRqIgNBJEcNAAsgBUEfdSEGQQAhA0EAIQUDQCAEQQhqIANqIgIoAgAhASAEIAY2AiwgAiABIAVBHXZqIANB6NbAgABqKAIAIAQoAixxaiIFQf////8BcTYCACADQQRqIgNBJEcNAAsgACAEQQhqQST8CgAAC8oFAQZ/I4CAgIAAQbABayICJICAgIAAQQAhAyACQQRqQQBBwAD8CwADQCACQQRqIANBAnRqIgQoAgAhBSABIQZBACEHA0AgBi0AACAHdCAFciEFIAZBAWohBiAHQQhqIgdBIEcNAAsgBCAFNgIAIAFBBGohASADQQFqIgNBEEcNAAsgAiACKAIEIgZB/////wFxNgJEIAIgAigCCCIHQQN0IAZBHXZyQf////8BcTYCSCACIAIoAgwiBkEGdCAHQRp2ckH/////AXE2AkwgAiACKAIQIgdBCXQgBkEXdnJB/////wFxNgJQIAIgAigCFCIGQQx0IAdBFHZyQf////8BcTYCVCACIAIoAhgiB0EPdCAGQRF2ckH/////AXE2AlggAiACKAIcIgZBEnQgB0EOdnJB/////wFxNgJcIAIgAigCICIHQRV0IAZBC3ZyQf////8BcTYCYCACIAIoAiQiBUEYdCAHQQh2ckH/////AXE2AmQgAiACKAJAIgdBDXY2AogBIAIgAigCKCIGQQJ2Qf////8BcTYCbCACIAZBG3QgBUEFdnJB/////wFxNgJoIAIgAigCLCIFQQF0IAZBH3ZyQf////8BcTYCcCACIAIoAjAiBkEEdCAFQRx2ckH/////AXE2AnQgAiACKAI0IgVBB3QgBkEZdnJB/////wFxNgJ4IAIgAigCOCIGQQp0IAVBFnZyQf////8BcTYCfCACIAIoAjwiBUENdCAGQRN2ckH/////AXE2AoABIAIgB0EQdCAFQRB2ckH/////AXE2AoQBIAJBjAFqIAJBxABqQcTWwIAAEIaDgIAAIAJBxABqIAJBjAFqQST8CgAAIAJBjAFqIAJB6ABqQaDWwIAAEIaDgIAAIAJB6ABqIAJBjAFqQST8CgAAIAAgAkHoAGogAkHEAGoQiYOAgAAgAkGwAWokgICAgAALgQEBA38jgICAgABBMGsiAySAgICAAEEAIQQgA0EMakEAQST8CwBBACEFA0AgA0EMaiAEaiABIARqKAIAIAVBHXZqIAIgBGooAgBqIgVB/////wFxNgIAIARBBGoiBEEkRw0ACyAAIANBDGpB6NbAgAAQh4OAgAAgA0EwaiSAgICAAAu+AgEBfyOAgICAAEHQAGsiAiSAgICAACACIAE1AAA3AwAgAiABMQAFQg6GIAExAARCBoaEIAExAAZCFoaENwMIIAIgATEACEINhiABMQAHQgWGhCABMQAJQhWGhDcDECACIAExAAtCC4YgATEACkIDhoQgATEADEIThoQ3AxggAiABMQAOQgqGIAExAA1CAoaEIAExAA9CEoaENwMgIAIgATUAEDcDKCACIAExABVCD4YgATEAFEIHhoQgATEAFkIXhoQ3AzAgAiABMQAYQg2GIAExABdCBYaEIAExABlCFYaENwM4IAIgATEAG0IMhiABMQAaQgSGhCABMQAcQhSGhDcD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QYAZahCQg4CAACADQRBPDQMgBEGAGWogBEGgGmogBEGIDmogAkGgAWxqEJiDgIAADAQLIAJBCEG018CAABDphICAAAALIAJBCEG018CAABDphICAAAALIAJBCEG018CAABDphICAAAALIAJBCEG018CAABDphICAAAALIARBiBhqIARBgBlqEJKDgIAAAkAgAUUNACABQX9qIQEMAQsLIAAgBEGIGGoQkYOAgAAgBEHAG2okgICAgAALggQBBH8jgICAgABBwAJrIgMkgICAgAAgA0H4AGogAUEoaiIEQSj8CgAAQQAhBQNAIANB+ABqIAVqIgYgBigCACABIAVqKAIAajYCACAFQQRqIgVBKEcNAAsgA0GgAWogBEEo/AoAACADQaABaiABEI2DgIAAIANByAFqIANB+ABqIAJBKGoQ+4KAgAAgAyADQaABaiACEPuCgIAAIANBKGogAUH4AGogAkH4AGoQ+4KAgAAgA0HQAGogAUHQAGogAkHQAGoQ+4KAgAAgA0GYAmogA0HQAGpBKPwKAABBACEFA0AgA0GYAmogBWoiBiAGKAIAIANB0ABqIAVqKAIAajYCACAFQQRqIgVBKEcNAAsgA0HwAWogA0HIAWpBKPwKAAAgA0HwAWogAxCNg4CAACAAIANB8AFqQSj8CgAAQQAhBQNAIANByAFqIAVqIgYgBigCACADIAVqKAIAajYCACAFQQRqIgVBKEcNAAsgAEEoaiADQcgBakEo/AoAACADQfABaiADQZgCakEo/AoAACADQfABaiADQShqEI2DgIAAIABB0ABqIANB8AFqQSj8CgAAQQAhBQNAIANBmAJqIAVqIgYgBigCACADQShqIAVqKAIAajYCACAFQQRqIgVBKEcNAAsgAEH4AGogA0GYAmpBKPwKAAAgA0HAAmokgICAgAALggQBBH8jgICAgABBwAJrIgMkgICAgAAgA0H4AGogAUEoaiIEQSj8CgAAQQAhBQNAIANB+ABqIAVqIgYgBigCACABIAVqKAIAajYCACAFQQRqIgVBKEcNAAsgA0GgAWogBEEo/AoAACADQaABaiABEI2DgIAAIANByAFqIANB+ABqIAIQ+4KAgAAgAyADQaABaiACQShqEPuCgIAAIANBKGogAUH4AGogAkH4AGoQ+4KAgAAgA0HQAGogAUHQAGogAkHQAGoQ+4KAgAAgA0GYAmogA0HQAGpBKPwKAABBACEFA0AgA0GYAmogBWoiBiAGKAIAIANB0ABqIAVqKAIAajYCACAFQQRqIgVBKEcNAAsgA0HwAWogA0HIAWpBKPwKAAAgA0HwAWogAxCNg4CAACAAIANB8AFqQSj8CgAAQQAhBQNAIANByAFqIAVqIgYgBigCACADIAVqKAIAajYCACAFQQRqIgVBKEcNAAsgAEEoaiADQcgBakEo/AoAACADQfABaiADQZgCakEo/AoAAEEAIQUDQCADQfABaiAFaiIGIAYoAgAgA0EoaiAFaigCAGo2AgAgBUEEaiIFQShHDQALIABB0ABqIANB8AFqQSj8CgAAIANBmAJqIANBKGoQjYOAgAAgAEH4AGogA0GYAmpBKPwKAAAgA0HAAmokgICAgAALtQEBAX8jgICAgABBwANrIgMkgICAgAAgA0GoAWpBKGogAUEoakEo/AoAACADQagBakHQAGogAUHQAGpBKPwKAAAgA0GoAWogAUEo/AoAAAJAIAJBf2oiAUUNAANAIANBCGogA0GoAWoQk4OAgAAgA0GoAWogA0EIahCSg4CAACABQX9qIgENAAsLIANBoAJqIANBqAFqEJODgIAAIAAgA0GgAmoQkIOAgAAgA0HAA2okgICAgAALiAEBAX8jgICAgABBwAJrIgEkgICAgAAgASAAQQMQmYOAgAAgAUGgAWpBAEEo/AsAIAFBoAFqQShqQYzXwIAAQSj8CgAAIAFB8AFqQYzXwIAAQSj8CgAAIAFBmAJqQQBBKPwLACABIAFBoAFqEJuDgIAAIQAgAUHAAmokgICAgAAgAEH/AXFBAEcLnQEBBH8jgICAgABBoAFrIgIkgICAgAAgAiAAIAFB0ABqIgMQ+4KAgAAgAkEoaiABIABB0ABqIgQQ+4KAgAAgAiACQShqEIODgIAAIQUgAkHQAGogAEEoaiADEPuCgIAAIAJB+ABqIAFBKGogBBD7goCAACAFIAJB0ABqIAJB+ABqEIODgIAAcRCOg4CAACEBIAJBoAFqJICAgIAAIAELlAEBAX8jgICAgABBMGsiAiSAgICAACACQQhqIAFBKPwKAAAgAkEIahCEg4CAACAAIAJBCGpBKPwKAAAgAEEoaiABQShqQSj8CgAAIABB0ABqIAFB0ABqQSj8CgAAIAJBCGogAUH4AGpBKPwKAAAgAkEIahCEg4CAACAAQfgAaiACQQhqQSj8CgAAIAJBMGokgICAgAAL/gwKAX8CfgF/AX4BfwF+AX8CfgF/FX4jgICAgABB8ABrIgIkgICAgAAgAkEEaiABEIWDgIAAIAIgAjUCFCIDQuzzt4oDfiACKAIIIgGtIgRC5+LkswF+IAIoAgQiBa0iBkLuyvX/AX58IAIoAgwiB60iCEKMk/D7AH58IAIoAhAiCa0iCkKD5oXTAX58IANC7fO3igF+fCILfSACKAIYIgwgBWqtIg1C7sr1/wF+fCACKAIcIgUgAWqtIg5C5uKktAF+fCACKAIgIgEgB2qtIg9Ci5Pw+wJ+fCAGQv8DfkL/////AYMiEELSscwEfiAEQu3zt4oBfiAGQoPmhdMBfnwiEXwgEELtp9fnAX4gBkLt87eKAX4iEnxCHYh8IhNCm/zRkgF+Qv////8BgyIUQhSGfCACKAIkIgcgCWqtIhVCguaF0wN+fCAHrSIWQv////8BfiIXIAGtIhhC/////wF+Ihl8IhogBa0iG0L//z9+fCIcfSAIQufi5LMBfiAEQu7K9f8BfnwgCkKMk/D7AH58IANCg+aF0wF+fCAMrSIdQv////8BfiIefSIfIBJ9IA1C7PO3igN+fCAUQs0CfnwgBEKD5oXTAX4gBkKMk/D7AH58IAhC7fO3igF+fCIgIBBCluuc7wF+fCAUQtKxzAR+fCAUQu2n1+cBfiATfEIdiHwiE0Kb/NGSAX5C/////wGDIhJCxfrO7wF+fCAEQoyT8PsAfiAGQufi5LMBfnwgCEKD5oXTAX58IApC7fO3igF+fCIhIBBCxfrO7wF+fCAUQpbrnO8BfnwgEkLSscwEfnwgEkLtp9fnAX4gE3xCHYh8IgRCm/zRkgF+Qv////8BgyIGQpbrnO8BfnwgCyAQQs0CfnwgFELF+s7vAX58IBJCluuc7wF+fCAGQtKxzAR+fCAGQu2n1+cBfiAEfEIdiHwiBEKb/NGSAX5C/////wGDIhRC0rHMBH58IBRC7afX5wF+IAR8Qh2IfCILQpv80ZIBfkL/////AYMiBELNAn58IA1CguaF0wN+IBF9IA5C7PO3igN+fCAKQufi5LMBfiAIQu7K9f8BfnwgA0KMk/D7AH58IBtC/////wF+IhEgHnwiE30iG3wgEkLNAn58IAZCxfrO7wF+fCAUQpbrnO8BfnwgBELSscwEfnwgBELtp9fnAX4gC3xCHYh8IgtCm/zRkgF+Qv////8BgyIIQsX6zu8BfnwgDUKLk/D7An4gIH0gDkKC5oXTA358IA9C7PO3igN+fCADQufi5LMBfiAKQu7K9f8BfnwgEyAZfH0iE3wgBkLNAn58IBRCxfrO7wF+fCAEQpbrnO8BfnwgCELSscwEfnwgCELtp9fnAX4gC3xCHYh8IgtCm/zRkgF+Qv////8BgyIKQpbrnO8BfnwgEEIUhiAhfSADQu7K9f8BfnwgDULm4qS0AX58IA5Ci5Pw+wJ+fCAPQoLmhdMDfnwgFULs87eKA358IBEgHUL//z9+fCAafCINfSAUQs0CfnwgBELF+s7vAX58IAhCluuc7wF+fCAKQtKxzAR+fCAKQu2n1+cBfiALfEIdiHwiC0Kb/NGSAX5C/////wGDIhBC0rHMBH58IBBC7afX5wF+IAt8Qh2IfCILp0H/////AXE2AkwgAiADQoLmhdMDfiAffSAOQu7K9f8BfnwgD0Lm4qS0AX58IBVCi5Pw+wJ+fCAXIBhC//8/fnwiDn0gEkIUhnwgCELNAn58IApCxfrO7wF+fCAQQpbrnO8BfnwgC0IdiHwiEqdB/////wFxNgJQIAIgD0LuyvX/AX4gA0KLk/D7An58IBZC//8/fiIPIBt8fSAVQubipLQBfnwgBkIUhnwgCkLNAn58IBBCxfrO7wF+fCASQh2IfCIGp0H/////AXE2AlQgAiAVQu7K9f8BfiADQubipLQBfnwgE30gFEIUhnwgEELNAn58IAZCHYh8IgOnQf////8BcTYCWCACIARCFIYgDXwgA0IdiHwiA6dB/////wFxNgJcIAIgCEIUhiAcfCADQh2IfCIDp0H/////AXE2AmAgAiAKQhSGIA58IANCHYh8IgOnQf////8BcTYCZCACIBBCFIYgD3wgA0IdiHwiA0IdiD4CbCACIAOnQf////8BcTYCaCACQShqIAJBzABqQYzZwIAAEIeDgIAAIAAgAkEoahCMg4CAACACQfAAaiSAgICAAAt6AQJ/I4CAgIAAQSBrIgIkgICAgAAgASwAH0F/ShCOg4CAACEDIAIgARCdg4CAACAAIAMgASACEJ+DgIAAcRCOg4CAADoAICAAIAEpABg3ABggACABKQAQNwAQIAAgASkACDcACCAAIAEpAAA3AAAgAkEgaiSAgICAAAtLAQN/QQEhAkEAIQMDQCABIANqLQAAIAAgA2otAABzIgRBACAEa3LAQX9KEI6DgIAAIAJxIQIgA0EBaiIDQSBHDQALIAIQjoOAgAALOgEBfyOAgICAAEEwayICJICAgIAAIAJBDGogARCIg4CAACAAIAJBDGoQjIOAgAAgAkEwaiSAgICAAAuXAgUBfwF+An8DfgJ/I4CAgIAAIQMgAEEAQYAC/AsAQgAhBCADQTBrIgVCADcDKCAFIAEpAAA3AwggBSABKQAINwMQIAUgASkAEDcDGCAFIAEpABg3AyBBwAAgAmshBkIBIAKthiIHQgGIIQggB0J/fCEJIAenIQpBACEBA0BBACABayEDAkADQCAFQQhqIAFBA3ZB+P///wFxaiILKQMAIAGtiCEHAkAgAUE/cSAGSQ0AIAspAwggA62GIAeEIQcLAkAgByAJgyAEfCIHpyILQQFxDQAgA0F/aiEDIAFBAWoiAUGAAkcNAQwCCwsgACABaiALIApBACAHIAhaIgEbazoAACABrSEEIAIgA2siAUGAAkkNAQsLC5ACAQJ/I4CAgIAAQaACayICJICAgIAAIAJBBGogARCKg4CAACACQYABaiACQQRqEP+CgIAAIAJBLGogAkGAAWoQgIOAgAAgAkHQAWogAkEsakEo/AoAACACQdABakGw2cCAABCNg4CAACACQfgBaiACQSxqQdjZwIAAEPuCgIAAQQAhAQNAIAJB+AFqIAFqIgMgAygCACABQbDZwIAAaigCAGo2AgAgAUEEaiIBQShHDQALIAJB1ABqIAJB0AFqIAJB+AFqEP6CgIAAIAAgAi0AVDoAUCAAIAJB2ABqQSj8CgAAIABBKGogAkEEakEo/AoAACAAQdQAakGw2cCAAEEo/AoAACACQaACaiSAgICAAAuMAQEBfyOAgICAAEEwayIFJICAgIAAIAEtAB9BB3YQjoOAgAAhASAFQQhqIAJBKPwKAAAgBUEIahCEg4CAACACIAVBCGogARD8goCAACAAIAJBKPwKAAAgAEH4AGogAiADEPuCgIAAIABBKGogA0Eo/AoAACAAQdAAaiAEQSj8CgAAIAVBMGokgICAgAALowIBAn8jgICAgABBgA9rIgIkgICAgAAgAkHgDWogARCUg4CAAEEAIQMDQCACIANqIAJB4A1qQaAB/AoAACADQaABaiIDQYAKRw0ACyACQcAMakEoaiABQShqQSj8CgAAIAJBwAxqQdAAaiABQdAAakEo/AoAACACQcAMaiABQSj8CgAAIAJB4A1qIAJBwAxqEJODgIAAIAJBgApqIAJB4A1qEJCDgIAAQQAhAwNAIAJB4A1qIAJBgApqIAIgA2oiARCYg4CAACACQcAMaiACQeANahCQg4CAACACQaALaiACQcAMahCUg4CAACABQaABaiACQaALakGgAfwKAAAgA0GgAWoiA0HgCEcNAAsgACACQYAK/AoAACACQYAPaiSAgICAAAvYAQEBfyOAgICAAEHAAGsiAiSAgICAACACQgA3AxggAkIANwMQIAJCADcDCCACQgA3AwAgAkIANwM4IAJCADcDMCACQgA3AyggAkIANwMgIAJBICABQSBBgNrAgAAQu4SAgAAgAkEgakEgIAFBIGpBIEGQ2sCAABC7hICAACAAIAIpAxg3ABggACACKQMQNwAQIAAgAikDCDcACCAAIAIpAwA3AAAgACACKQMgNwAgIAAgAikDKDcAKCAAIAIpAzA3ADAgACACKQM4NwA4IAJBwABqJICAgIAAC2UBAX8jgICAgABBwABrIgIkgICAgAAgAkEAQcAA/AsAIAJBICABQSBBoNrAgAAQu4SAgAAgAkEgakEgIAFBIGpBIEGw2sCAABC7hICAACAAIAJBwAD8CgAAIAJBwABqJICAgIAAC24BAn8jgICAgABBEGsiAiSAgICAAAJAAkAgASgCCCIDIAEoAgRPDQAgAEEAOgAAIAEgA0EBajYCCCAAIAEoAgAgA2otAAA6AAEMAQsgAkEENgIEIAAgASACQQRqEKiDgIAACyACQRBqJICAgIAAC1QBAX8jgICAgABBEGsiAySAgICAACADQQhqIAEgASgCCBCvg4CAACACIAMoAgggAygCDBCwg4CAACEBIABBAToAACAAIAE2AgQgA0EQaiSAgICAAAtkAQJ/I4CAgIAAQRBrIgIkgICAgAACQAJAIAEoAggiAyABKAIETw0AIABBADoAACAAIAEoAgAgA2otAAA6AAEMAQsgAkEENgIEIAAgASACQQRqEKiDgIAACyACQRBqJICAgIAAC5cFAQJ/I4CAgIAAQRBrIgMkgICAgAAgA0EEaiAAEKeDgIAAAkACQCADLQAEQQFHDQAgAygCCCECDAELAkACQAJAAkACQAJAAkACQAJAAkACQCADLQAFIgRB7QBKDQACQCAEQeEASg0AIARBIkYNAiAEQS9GDQQgBEHcAEYNAwwLCyAEQZ5/ag4FBAoKCgUKCyAEQZJ/ag4IBQkJCQYJBwgJCwJAIAIoAggiACACKAIARw0AIAIQxYSAgAALIAIoAgQgAGpBIjoAACACIABBAWo2AghBACECDAkLAkAgAigCCCIAIAIoAgBHDQAgAhDFhICAAAsgAigCBCAAakHcADoAACACIABBAWo2AghBACECDAgLAkAgAigCCCIAIAIoAgBHDQAgAhDFhICAAAsgAigCBCAAakEvOgAAIAIgAEEBajYCCEEAIQIMBwsCQCACKAIIIgAgAigCAEcNACACEMWEgIAACyACKAIEIABqQQg6AAAgAiAAQQFqNgIIQQAhAgwGCwJAIAIoAggiACACKAIARw0AIAIQxYSAgAALIAIoAgQgAGpBDDoAACACIABBAWo2AghBACECDAULAkAgAigCCCIAIAIoAgBHDQAgAhDFhICAAAsgAigCBCAAakEKOgAAIAIgAEEBajYCCEEAIQIMBAsCQCACKAIIIgAgAigCAEcNACACEMWEgIAACyACKAIEIABqQQ06AAAgAiAAQQFqNgIIQQAhAgwDCwJAIAIoAggiACACKAIARw0AIAIQxYSAgAALIAIoAgQgAGpBCToAACACIABBAWo2AghBACECDAILIAAgASACEKuDgIAAIQIMAQsgA0EMNgIEIAAgA0EEahCsg4CAACECCyADQRBqJICAgIAAIAIL4QwBB38jgICAgABBIGsiAySAgICAAAJAAkACQAJAAkAgACgCBCIEIAAoAggiBUkNAAJAAkAgBCAFa0EDSw0AIAAgBDYCCCADQQQ2AhQgA0EMaiAAIANBFGoQrYOAgAAgBCEGDAELIAAgBUEEaiIGNgIIAkAgACgCACAFaiIFLQABQQF0LwHA2sCAACAFLQAAQQF0LwHA3sCAAHLBQQh0IAUtAAJBAXQuAcDewIAAciAFLQADQQF0LgHA2sCAAHIiBUEASA0AIANBADsBDCADIAU7AQ4MAQsgA0EMNgIUIANBDGogACADQRRqEK2DgIAACyADLwEMQQFGDQMgAy8BDiEFAkACQAJAAkACQAJAAkACQAJAAkACQCABRQ0AIAVBgHhxQf//A3FBgLgDRg0BCyAFQYDIAGpB//8DcUGA+ANPDQEgBSEHDAILIANBFDYCFCAAIANBFGoQrIOAgAAhAAwNCyAAKAIAIQgDQCADQRRqIAAQqYOAgAAgAy0AFEEBRg0LIAMtABVB3ABHDQUgACAGQQFqNgIIIANBFGogABCpg4CAACADLQAUDQsgAy0AFUH1AEcNBCAEIAZBAmoiB0kNCgJAAkAgBCAHa0EDSw0AIAAgBDYCCCADQQQ2AhQgA0EMaiAAIANBFGoQrYOAgAAgBCEGDAELIAAgBkEGaiIGNgIIAkAgCCAHaiIHLQABQQF0LwHA2sCAACAHLQAAQQF0LwHA3sCAAHLBQQh0IActAAJBAXQuAcDewIAAciAHLQADQQF0LgHA2sCAAHIiB0EASA0AIANBADsBDCADIAc7AQ4MAQsgA0EMNgIUIANBDGogACADQRRqEK2DgIAACyADLwEMDQwgAy8BDiIHQYDAAGpB//8DcUH/9wNLDQIgAQ0DAkAgAigCACACKAIIIglrQQNLDQAgAiAJQQRBAUEBEOiDgIAAIAIoAgghCQsgAigCBCAJaiIJQe0BOgAAIAlBAmogBUE/cUGAAXI6AAAgCSAFQQZ2QS9xQYABcjoAASACIAIoAghBA2o2AgggByEFIAdBgMgAakH//wNxQYD4A08NAAsLIAdB//8DcUGAAUkNBAJAIAIoAgAgAigCCCIAa0EDSw0AIAIgAEEEQQFBARDog4CAACACKAIIIQALIAIoAgQgAGohACAHQf//A3FBgBBPDQUgB0EGdkFAciEFQQIhBgwGCyAFQYDQAGpB//8DcUEKdCAHQYDIAGpB//8DcXIiBUGAgARqIQYCQCACKAIAIAIoAggiAGtBA0sNACACIABBBEEBQQEQ6IOAgAAgAigCCCEACyACKAIEIABqIgAgBkESdkHwAXI6AAAgAEEDaiAHQT9xQYABcjoAACAAIAVBBnZBP3FBgAFyOgACIAAgBkEMdkE/cUGAAXI6AAEgAiACKAIIQQRqNgIIQQAhAAwKCyADQRQ2AhQgACADQRRqEKyDgIAAIQAMCQsCQCABDQACQCACKAIAIAIoAggiBmtBA0sNACACIAZBBEEBQQEQ6IOAgAAgAigCCCEGCyACKAIEIAZqIgZB7QE6AAAgBkECaiAFQT9xQYABcjoAACAGIAVBBnZBL3FBgAFyOgABIAIgAigCCEEDajYCCCAAQQAgAhCqg4CAACEADAkLIAAgBkECajYCCCADQRc2AhQgACADQRRqEKyDgIAAIQAMCAsCQCABDQACQCACKAIAIAIoAggiAGtBA0sNACACIABBBEEBQQEQ6IOAgAAgAigCCCEACyACKAIEIABqIgBB7QE6AAAgAEECaiAFQT9xQYABcjoAACAAIAVBBnZBL3FBgAFyOgABIAIgAigCCEEDajYCCEEAIQAMCAsgACAGQQFqNgIIIANBFzYCFCAAIANBFGoQrIOAgAAhAAwHCwJAIAIoAggiACACKAIARw0AIAIQxYSAgAALIAIoAgQgAGogBzoAACACIABBAWo2AghBACEADAYLIAAgB0EGdkE/cUGAAXI6AAEgB0GA4ANxQQx2QWByIQVBAyEGCyAAIAU6AAAgACAGakF/aiAHQT9xQYABcjoAACACIAIoAgggBmo2AghBACEADAQLIAUgBCAEQaDjwIAAEOCEgIAAAAsgByAEIARBoOPAgAAQ4ISAgAAACyADKAIYIQAMAQsgAygCECEACyADQSBqJICAgIAAIAALSAEBfyOAgICAAEEQayICJICAgIAAIAJBCGogACAAKAIIEK+DgIAAIAEgAigCCCACKAIMELCDgIAAIQAgAkEQaiSAgICAACAAC1QBAX8jgICAgABBEGsiAySAgICAACADQQhqIAEgASgCCBCvg4CAACACIAMoAgggAygCDBCwg4CAACEBIABBATsBACAAIAE2AgQgA0EQaiSAgICAAAtUAQF/I4CAgIAAQRBrIgMkgICAgAAgA0EIaiABIAEoAggQr4OAgAAgAiADKAIIIAMoAgwQsIOAgAAhASAAQQI2AgAgACABNgIEIANBEGokgICAgAAL0AQBBn8CQCACIAEoAgQiA0sNACABKAIAIQFBACEEAkAgAkUNAAJAAkACQAJAAkACQAJAAkAgASACaiIDIAEQgoSAgAAiBUEDSw0AIANBf2ohAwwBC0GAgoQIIANBfGooAAAiBkGKlKjQAHNrIAZyQYCBgoR4cUGAgYKEeEYNASADQX9qIQMMAgsDQCADLQAAQQpGDQYgAyABTSEFIANBf2ohAyAFDQcMAAsLIAIgA0EDcSIGayEDAkAgBUEJSQ0AIAEgA2ohBSADQQhIDQQMAwsgA0EBSA0FIAEgBkF/cyACamohAwwBCwNAIAMtAABBCkYNBCADIAFNIQUgA0F/aiEDIAUNBQwACwsDQCADLQAAQQpGDQMgAyABTSEFIANBf2ohAyAFDQQMAAsLA0BBgIKECCADQXhqIgcgAWoiCCgCACIGQYqUqNAAc2sgBnJBgIGChHhxQYCBgoR4Rw0BQYCChAggASADaiIFQXxqKAIAIgZBipSo0ABzayAGckGAgYKEeHFBgIGChHhHDQEgA0EQSCEGIAghBSAHIQMgBkUNAAsgByABaiEFCyAFIAFNDQEgBUF/aiEDA0AgAy0AAEEKRg0BIAMgAU0hBSADQX9qIQMgBQ0CDAALCyADIAEQgoSAgABBAWohBAtBASEDAkAgASABIARqTw0AQQAhAyAEIQUDQCADIAEtAABBCkZqIQMgAUEBaiEBIAVBf2oiBQ0ACyADQQFqIQMLIAAgAzYCACAAIAIgBGs2AgQPC0EAIAIgA0GQ48CAABDghICAAAALSgEBfxDYgYCAAAJAQRRBBBDUgYCAACIDDQBBBEEUEMSEgIAAAAsgAyACNgIQIAMgATYCDCADIAAoAgg2AgggAyAAKQIANwIAIAMLrQEBA38jgICAgABBIGsiBCSAgICAACAEQQhqIAIgAxDhhICAAAJAAkAgBCgCCEEBRw0AIAQoAgwhBSAEIAEgASgCCBCvg4CAACAEKAIAIQYgBCgCBCEBIARBDzYCFEEAIQIgBEEUaiAGQQAgASAFIANraiIDIAMgAUsbELCDgIAAIQMMAQsgBCgCECEDIAQoAgwhAgsgACACNgIAIAAgAzYCBCAEQSBqJICAgIAAC+kFAgZ/AX4CQAJAAkACQAJAAkACQCAAKAIIIgIgACgCBCIDRg0AIAIgA08NASAAKAIAIgQgAmotAAAiBUEiRg0AIAVB3ABGDQACQCABRQ0AIAVBIEkNAQsgACACQQFqIgU2AgggAyAFayEGAkAgAQ0AQQAhAiADIAVGDQcCQCAEIANqIgcgBCAFaiIBEIKEgIAAQQNLDQAgBiEEIAEhAgNAIAItAAAiA0EiRg0IIANB3ABGDQggAkEBaiECIARBf2oiBA0ADAcLCyAGIQMgASECQYCChAggASgAACIEQaLEiJECc2sgBHJBgIGChHhxQYCBgoR4Rw0DIAYhAyABIQJBgIKECCAEQdy48eIFc2sgBHJBgIGChHhxQYCBgoR4Rw0DIAFBBCABQQNxayIDaiECIAMgBkF8akoNBCAHQXxqIQQDQEGAgoQIIAIoAgAiA0GixIiRAnNrIANyQYCBgoR4cUGAgYKEeEcNBUGAgoQIIANB3Ljx4gVzayADckGAgYKEeHFBgIGChHhHDQUgAkEEaiICIARNDQAMBQsLAkAgBkH4////B3EiAkUNAEEAIAJrIQMgBSECAkADQCAEIAJqKQAAIghCf4UgCEKixIiRosSIkSKFQv/9+/fv37//fnwgCELgv//+/fv37198hCAIQty48eLFi5eu3ACFQv/9+/fv37//fnyEg0KAgYKEiJCgwIB/gyIIUEUNASACQQhqIQIgA0EIaiIDRQ0CDAALCyAAIAh6p0EDdiACajYCCA8LIAAgBkF4cSAFajYCCCAAELODgIAACw8LIAIgA0GA48CAABDphICAAAALA0AgAi0AACIEQSJGDQMgBEHcAEYNAyACQQFqIQIgA0F/aiIDDQAMAgsLIAIgB08NAANAIAItAAAiA0EiRg0CIANB3ABGDQIgAkEBaiICIAdHDQALCyAFIQMgBiECDAELIAIgARCChICAACECIAAoAgghAwsgACACIANqNgIIC1MBBH8CQCAAKAIIIgEgACgCBCICTw0AIAAoAgAhAwNAIAMgAWotAAAiBEEiRg0BIARB3ABGDQEgBEEgSQ0BIAAgAUEBaiIBNgIIIAIgAUcNAAsLC1wBA38jgICAgABBEGsiAiSAgICAACACQQhqIAEgASgCBCIDIAEoAghBAWoiBCADIARJGxCvg4CAACACKAIMIQEgACACKAIINgIAIAAgATYCBCACQRBqJICAgIAAC0oBAX8jgICAgABBEGsiAiSAgICAACACQQhqIAEgASgCCBCvg4CAACACKAIMIQEgACACKAIINgIAIAAgATYCBCACQRBqJICAgIAAC6UEAQd/I4CAgIAAQRBrIgMkgICAgAACQAJAAkACQAJAAkACQANAIAEoAgghBCABQQEQsoOAgAAgASgCCCIFIAEoAgQiBkYNAiAFIAZPDQMCQCABKAIAIgcgBWoiCC0AACIJQdwARg0AIAlBIkYNAiABIAVBAWo2AgggA0EQNgIEIAAgASADQQRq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aiAAIAIQ6oOAgAAgASgCDCECIAEoAggiAA0ACwsgAUEgaiSAgICAAAuyAgEFfyAAKAIIIQICQAJAAkAgAUGAAUkNAAJAQQJBA0EEIAFBgIAESRsgAUGAEEkiAxsiBCAAKAIAIAJrTQ0AIAAgAiAEQQFBARDog4CAAAsgAUE/cUGAf3IhBSAAKAIEIAJqIQQgAUEGdiEGIANFDQEgBCAFOgABIAQgBkHAAXI6AABBAiEBDAILAkAgACgCACACRw0AIAAgAkEBQQFBARDog4CAAAsgACgCBCACaiABOgAAQQEhAQwBCyABQQx2IQMgBkE/cUGAf3IhBgJAIAFB//8DSw0AIAQgBToAAiAEIAY6AAEgBCADQeABcjoAAEEDIQEMAQsgBCAFOgADIAQgBjoAAiAEIANBP3FBgH9yOgABIAQgAUESdkFwcjoAAEEEIQELIAAgASACajYCCEEAC14BAX8CQAJAAkAgAiAAKAIAIAAoAggiA2tNDQAgACADIAJBAUEBEOiDgIAAIAAoAgghAwwBCyACRQ0BCyACRQ0AIAAoAgQgA2ogASAC/AoAAAsgACADIAJqNgIIQQALGQAgACgCACIAKAIEIAAoAgggARCUhYCAAAsUACAAKAIAIAAoAgQgARCIhICAAAsOACAAQQhBGBDmg4CAAAsOACAAQQFBARDmg4CAAAuHAQECfyOAgICAAEEQayICJICAgIAAAkACQCABKAIgIgMNAEEAIQEMAQsgASADQX9qNgIgAkAgARDvg4CAACIBRQ0AIAJBCGogARDYg4CAACACKAIMIQMgAigCCCEBDAELQdTmwIAAEPeEgIAAAAsgACADNgIEIAAgATYCACACQRBqJICAgIAACxQAIABBgObAgAAgASACEN6EgIAACxQAIABBKDYCBCAAQeTmwIAANgIACwkAIABBADYCAAsCAAseACAAQQApApTnwIAANwIIIABBACkCjOfAgAA3AgALygEDAX8BfAF+I4CAgIAAQSBrIgIkgICAgAACQAJAAkACQCABKAIADgMAAQIACwJAAkAgASsDCCIDvUIBhkL/////////b1gNAEEAIQFCfyEEDAELIAJBADoACCACQQhqEICEgIAAQQIhAUICIQQLIAAgAzkDECAAIAQ3AwggACABOgAADAILIABCADcDCCAAQQI6AAAgACABKQMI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Sw0CCyAAEJqEgIAADwtByPzAgABBLkH4/MCAABDThICAAAALQYj9wIAAQS5BuP3AgAAQ04SAgAAAC54HAQV/IABBeGoiASAAQXxqKAIAIgJBeHEiAGohAwJAAkAgAkEBcQ0AIAJBAnFFDQEgASgCACICIABqIQACQCABIAJrIgFBACgCmMfBgABHDQAgAygCBEEDcUEDRw0BQQAgADYCkMfBgAAgAyADKAIEQX5xNgIEIAEgAEEBcjYCBCADIAA2AgAPCyABIAIQnISAgAALAkACQAJAAkACQAJAAkACQCADKAIEIgJBAnENACADQQAoApzHwYAARg0CIANBACgCmMfBgABGDQUgAyACQXhxIgIQnISAgAAgASACIABqIgBBAXI2AgQgASAAaiAANgIAIAFBACgCmMfBgABHDQFBACAANgKQx8GAAA8LIAMgAkF+cTYCBCABIABBAXI2AgQgASAAaiAANgIACyAAQYACSQ0BIAEgABCihICAAEEAIQFBAEEAKAKwx8GAAEF/aiIANgKwx8GAACAARQ0CDAYLQQAgATYCnMfBgABBAEEAKAKUx8GAACAAaiIANgKUx8GAACABIABBAXI2AgQCQCABQQAoApjHwYAARw0AQQBBADYCkMfBgABBAEEANgKYx8GAAAsgAEEAKAKox8GAACIETQ0FQVBBACgCtMfBgAAiAWtBd3FBA0YNBUEAKAKcx8GAACIARQ0FQQAhAkEAKAKUx8GAACIFQSlJDQQgAUUNA0HwxMGAACEBA0ACQCABKAIAIgMgAEsNACAAIAMgASgCBGpJDQYLIAEoAgghAQwACwsCQAJAQQAoAojHwYAAIgNBASAAQQN2dCICcQ0AQQAgAyACcjYCiMfBgAAgAEH4AXFBgMXBgABqIgAhAwwBCyAAQfgBcSIAQYDFwYAAaiEDIABBiMXBgABqKAIAIQALIAMgATYCCCAAIAE2AgwgASADNgIMIAEgADYCCA8LAkBBACgC+MTBgAAiAEUNAEEAIQEDQCABQQFqIQEgACgCCCIADQALC0EAIAFBACgCuMfBgAAiACABIABLG0F/IAAbNgKwx8GAAA8LQQAgATYCmMfBgABBAEEAKAKQx8GAACAAaiIANgKQx8GAACABIABBAXI2AgQgASAAaiAANgIADwtByP3AgAAQ/4SAgAAACwJAQQAoAvjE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gACtQiCGIAFBD2qthDcDAEHghcCAACABIAAQ34SAgAAAC0QBAX8jgICAgABBEGsiAiSAgICAACACQQhqIAFBlP7AgABBCxDvhICAACACQQhqEOyEgIAAIQEgAkEQaiSAgICAACABC2gBAn8jgICAgABBEGsiASSAgICAACABQQA6AA8Q2IGAgAACQEEBQQEQ1IGAgAAiAg0AQQFBARDEhICAAAALIAAgAUEPaq03AwAgACACrTcDCCACQQFBARDVgYCAACABQRBqJICAgIAACx4AIABBACkCwPzAgAA3AgggAEEAKQK4/MCAADcCAAseACAAQQApArD8wIAANwIIIABBACkCqPzAgAA3AgALRAACQCAAKAIAQX9GDQAgASAAKAIEIAAoAggQ+YSAgAAPCyABKAIAIAEoAgQgACgCDCgCACIAKAIAIAAoAgQQ3oSAgAALngIBBn8gACgCCCECAkACQCABQYABTw0AQQEhAwwBCwJAIAFBgBBPDQBBAiEDDAELQQNBBCABQYCABEkbIQMLAkAgAyAAKAIAIAJrTQ0AIAAgAiADQQFBARCKhICAAAsgACgCBCACaiEEAkACQCABQYABSQ0AIAFBP3FBgH9yIQUgAUEGdiEGAkAgAUGAEE8NACAEIAU6AAEgBCAGQcABcjoAAAwCCyABQQx2IQcgBkE/cUGAf3IhBgJAIAFB//8DSw0AIAQgBToAAiAEIAY6AAEgBCAHQeABcjoAAAwCCyAEIAU6AAMgBCAGOgACIAQgB0E/cUGAf3I6AAEgBCABQRJ2QXByOgAADAELIAQgAToAAAsgACADIAJqNgIIQQALXgEBfwJAAkACQCACIAAoAgAgACgCCCIDa00NACAAIAMgAkEBQQEQioSAgAAgACgCCCEDDAELIAJFDQELIAJFDQAgACgCBCADaiABIAL8CgAACyAAIAMgAmo2AghBAAsUACAAQYT+wIAANgIEIAAgATYCAAsMACAAIAEpAgA3AwALVAECfyABKAIEIQIgASgCACEDENiBgIAAAkBBCEEEENSBgIAAIgENAEEEQQgQxISAgAAACyABIAI2AgQgASADNgIAIABBhP7AgAA2AgQgACABNgIACxQAIAEgACgCACAAKAIEEPmEgIAAC6EBAgJ/AX4jgICAgABBIGsiAiSAgICAAAJAIAEoAgBBf0cNACAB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BEEEdiIEDQALIAFBAUHsu8GAAEECIAJBCGogA2pBCGpBACADaxDwhICAACEECyACQRBqJICAgIAAIAQLwgEBBX8jgICAgABBEGsiAiSAgICAAEEBIQMCQCABKAIAIgRBJyABKAIEIgUoAhAiARGEgICAAICAgIAADQBBASEDIAIgACgCAEEBQQAQ5ISAgAACQAJAIAItAA0iAEGBAUkNACAEIAIoAgAgARGEgICAAICAgIAARQ0BDAILIAQgAiACLQAMIgZqIAAgBmsgBSgCDBGDgICAAICAgIAADQELIARBJyABEYSAgIAAgICAgAAhAwsgAkEQaiSAgICAACADCxMAQeOxwYAAQTMgABDfhICAAAALSgEBfyOAgICAAEEQayIDJICAgIAAIAMgATYCBCADIAA2AgAgA0HRgICAAK1CIIYgA62ENwMIQcmGwIAAIANBCGogAhDfhICAAAALHAAgACgCACABIAAoAgQoAgwRhICAgACAgICAAAscACABKAIAIAEoAgQgACgCACAAKAIEEN6EgIAACxMAQfKtwYAAQSggABDThICAAAALfgECfyOAgICAAEEQayICJICAgIAAIAAoAgAhA0EAIQADQCACQQhqIABqQQdqIANBD3EtAOSjwYAAOgAAIABBf2ohACADQQR2IgMNAAsgAUEBQey7wYAAQQIgAkEIaiAAakEIakEAIABrEPCEgIAAIQAgAkEQaiSAgICAACAAC6YCAQV/AkACQAJAAkAgAkEDakF8cSIEIAJHDQAgA0F4aiEFQQAhBAwBCyAEIAJrIgQgAyAEIANJGyEEAkAgA0UNAEEAIQYgAUH/AXEhB0EBIQgDQCAHIAIgBmotAABGDQQgBCAGQQFqIgZHDQALCyAEIANBeGoiBUsNAQsgAUH/AXFBgYKECGwhBgNAQYCChAggAiAEaiIHKAIAIAZzIghrIAhyQYCChAggB0EEaigCACAGcyIHayAHcnFBgIGChHhxQYCBgoR4Rw0BIARBCGoiBCAFTQ0ACwsCQCADIARGDQAgAUH/AXEhBkEBIQgDQAJAIAYgAiAEai0AAEcNACAEIQYMAwsgAyAEQQFqIgRHDQALC0EAIQgLIAAgBjYCBCAAIAg2AgALCwBBACgCvMfBgAALGABB/LLBgABBmQFByLPBgAAQ34SAgAAACyMBAX9BASAAQQFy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aW52YWxpZCB2YWx1ZTogwAssIGV4cGVjdGVkIMAAEGFzc2VydGlvbiBgbGVmdCDAFyByaWdodGAgZmFpbGVkCiAgbGVmdDogwAkKIHJpZ2h0OiDAABBhc3NlcnRpb24gYGxlZnQgwBAgcmlnaHRgIGZhaWxlZDogwAkKICBsZWZ0OiDACQogcmlnaHQ6IMAACmlvIGVycm9yOiDAAEhjYW5ub3QgYWNjZXNzIGEgVGhyZWFkIExvY2FsIFN0b3JhZ2UgdmFsdWUgZHVyaW5nIG9yIGFmdGVyIGRlc3RydWN0aW9uOiDAABdzdHJlYW1pbmcgcmVhZCBmYWlsZWQ6IMAAwAI6IMAAL3J1c3RjLzRmZTgzZDgzN2Q0ZmI2M2YwYzQ5ZTliZjVjNzRlYTA3Y2I4Y2VkMjUvbGlicmFyeS9hbGxvYy9zcmMvY29sbGVjdGlvbnMvYnRyZWUvbWFwL2VudHJ5LnJzAC93b3Jrc3BhY2Uvc2NyYXRjaC8yNGU0MmUxOTk4ZmUvYnVpbGQvY2FyZ28vcmVnaXN0cnkvc3JjL2luZGV4LmNyYXRlcy5pby0xOTQ5Y2Y4YzZiNWI1NTdmL2N1cnZlMjU1MTktZGFsZWstNC4xLjQvc3JjL3dpbmRvdy5ycwAvY2FyZ28vcmVnaXN0cnkvMjVjZGQ1N2ZhZTlmMDQ2Mi9oYXNoYnJvd24tMC4xNy4xL3NyYy9yYXcucnMAL3J1c3RjLzRmZTgzZDgzN2Q0ZmI2M2YwYzQ5ZTliZjVjNzRlYTA3Y2I4Y2VkMjUvbGlicmFyeS9jb3JlL3NyYy9udW0vaW1wL2ZsdDJkZWMvc3RyYXRlZ3kvZ3Jpc3UucnMAL3J1c3RjLzRmZTgzZDgzN2Q0ZmI2M2YwYzQ5ZTliZjVjNzRlYTA3Y2I4Y2VkMjUvbGlicmFyeS9jb3JlL3NyYy9zbGljZS9zb3J0L3NoYXJlZC9zbWFsbHNvcnQucnMAL3J1c3RjLzRmZTgzZDgzN2Q0ZmI2M2YwYzQ5ZTliZjVjNzRlYTA3Y2I4Y2VkMjUvbGlicmFyeS9jb3JlL3NyYy9zbGljZS9zb3J0L3N0YWJsZS9xdWlja3NvcnQucnMAL3J1c3RjLzRmZTgzZDgzN2Q0ZmI2M2YwYzQ5ZTliZjVjNzRlYTA3Y2I4Y2VkMjUvbGlicmFyeS9hbGxvYy9zcmMvZm10LnJzAC93b3Jrc3BhY2Uvc2NyYXRjaC8yNGU0MmUxOTk4ZmUvYnVpbGQvY2FyZ28vcmVnaXN0cnkvc3JjL2luZGV4LmNyYXRlcy5pby0xOTQ5Y2Y4YzZiNWI1NTdmL3NoYTItMC4xMC45L3NyYy9zaGEyNTYvc29mdC5ycwAvcnVzdGMvNGZlODNkODM3ZDRmYjYzZjBjNDllOWJmNWM3NGVhMDdjYjhjZWQyNS9saWJyYXJ5L2NvcmUvc3JjL251bS9pbXAvZGl5X2Zsb2F0LnJzAC93b3Jrc3BhY2Uvc2NyYXRjaC8yNGU0MmUxOTk4ZmUvYnVpbGQvY2FyZ28vcmVnaXN0cnkvc3JjL2luZGV4LmNyYXRlcy5pby0xOTQ5Y2Y4YzZiNWI1NTdmL3NlcmRlX3dpdGgtMy4yNS4wL3NyYy91dGlscy5ycwAvcnVzdGMvNGZlODNkODM3ZDRmYjYzZjBjNDllOWJmNWM3NGVhMDdjYjhjZWQyNS9saWJyYXJ5L3N0ZC9zcmMvc3lzL3N5bmMvcndsb2NrL25vX3RocmVhZHMucnMAL3J1c3RjLzRmZTgzZDgzN2Q0ZmI2M2YwYzQ5ZTliZjVjNzRlYTA3Y2I4Y2VkMjUvbGlicmFyeS9jb3JlL3NyYy9zbGljZS9pdGVyLnJzAC93b3Jrc3BhY2Uvc2NyYXRjaC8yNGU0MmUxOTk4ZmUvYnVpbGQvY2FyZ28vcmVnaXN0cnkvc3JjL2luZGV4LmNyYXRlcy5pby0xOTQ5Y2Y4YzZiNWI1NTdmL2N1cnZlMjU1MTktZGFsZWstNC4xLjQvc3JjL3NjYWxhci5ycwAvcnVzdGMvNGZlODNkODM3ZDRmYjYzZjBjNDllOWJmNWM3NGVhMDdjYjhjZWQyNS9saWJyYXJ5L2FsbG9jL3NyYy9jb2xsZWN0aW9ucy9idHJlZS9tYXAucnMAL3J1c3RjLzRmZTgzZDgzN2Q0ZmI2M2YwYzQ5ZTliZjVjNzRlYTA3Y2I4Y2VkMjUvbGlicmFyeS9jb3JlL3NyYy9udW0vaW1wL2ZsdDJkZWMvc3RyYXRlZ3kvZHJhZ29uLnJzAC9ydXN0Yy80ZmU4M2Q4MzdkNGZiNjNmMGM0OWU5YmY1Yzc0ZWEwN2NiOGNlZDI1L2xpYnJhcnkvY29yZS9zcmMvbnVtL2ltcC9iaWdudW0ucnMAL3J1c3RjLzRmZTgzZDgzN2Q0ZmI2M2YwYzQ5ZTliZjVjNzRlYTA3Y2I4Y2VkMjUvbGlicmFyeS9zdGQvc3JjL3RocmVhZC9sb2NhbC5ycwBjb250cmFjdHMvc29jaWFsLW9iamVjdC9zcmMvY2Fub25pY2FsLnJzAC93b3Jrc3BhY2Uvc2NyYXRjaC8yNGU0MmUxOTk4ZmUvYnVpbGQvY2FyZ28vcmVnaXN0cnkvc3JjL2luZGV4LmNyYXRlcy5pby0xOTQ5Y2Y4YzZiNWI1NTdmL3NoYTItMC4xMC45L3NyYy9jb3JlX2FwaS5ycwAvcnVzdGMvNGZlODNkODM3ZDRmYjYzZjBjNDllOWJmNWM3NGVhMDdjYjhjZWQyNS9saWJyYXJ5L2NvcmUvc3JjL2lvL2JvcnJvd2VkX2J1Zi5ycwAvcnVzdGMvNGZlODNkODM3ZDRmYjYzZjBjNDllOWJmNWM3NGVhMDdjYjhjZWQyNS9saWJyYXJ5L2FsbG9jL3NyYy9jb2xsZWN0aW9ucy9idHJlZS9uYXZpZ2F0ZS5ycwBjb250cmFjdHMvc29jaWFsLW9iamVjdC9zcmMvdmFsaWRhdGUucnMAL3dvcmtzcGFjZS9zY3JhdGNoLzI0ZTQyZTE5OThmZS9idWlsZC9jYXJnby9yZWdpc3RyeS9zcmMvaW5kZXguY3JhdGVzLmlvLTE5NDljZjhjNmI1YjU1N2YvZWQyNTUxOS1kYWxlay0yLjIuMC9zcmMvc2lnbmF0dXJlLnJzAC93b3Jrc3BhY2Uvc2NyYXRjaC8yNGU0MmUxOTk4ZmUvYnVpbGQvY2FyZ28vcmVnaXN0cnkvc3JjL2luZGV4LmNyYXRlcy5pby0xOTQ5Y2Y4YzZiNWI1NTdmL2RpZ2VzdC0wLjEwLjcvc3JjL2NvcmVfYXBpL2N0X3ZhcmlhYmxlLnJzAC9ydXN0Yy80ZmU4M2Q4MzdkNGZiNjNmMGM0OWU5YmY1Yzc0ZWEwN2NiOGNlZDI1L2xpYnJhcnkvYWxsb2Mvc3JjL2NvbGxlY3Rpb25zL2J0cmVlL25vZGUucnMAL3dvcmtzcGFjZS9zY3JhdGNoLzI0ZTQyZTE5OThmZS9idWlsZC9jYXJnby9yZWdpc3RyeS9zcmMvaW5kZXguY3JhdGVzLmlvLTE5NDljZjhjNmI1YjU1N2YvZnJlZW5ldC1zdGRsaWItMC44LjUvc3JjL2NvbnRyYWN0X2ludGVyZmFjZS93YXNtX2ludGVyZmFjZS5ycwAvcnVzdGMvNGZlODNkODM3ZDRmYjYzZjBjNDllOWJmNWM3NGVhMDdjYjhjZWQyNS9saWJyYXJ5L2NvcmUvc3JjL2ZtdC9tb2QucnMAL3J1c3RjLzRmZTgzZDgzN2Q0ZmI2M2YwYzQ5ZTliZjVjNzRlYTA3Y2I4Y2VkMjUvbGlicmFyeS9jb3JlL3NyYy9zdHIvbW9kLnJzAC9ydXN0Yy80ZmU4M2Q4MzdkNGZiNjNmMGM0OWU5YmY1Yzc0ZWEwN2NiOGNlZDI1L2xpYnJhcnkvYWxsb2Mvc3JjL3Jhd192ZWMvbW9kLnJzAC9ydXN0Yy80ZmU4M2Q4MzdkNGZiNjNmMGM0OWU5YmY1Yzc0ZWEwN2NiOGNlZDI1L2xpYnJhcnkvY29yZS9zcmMvbnVtL2ltcC9mbHQyZGVjL21vZC5ycwAvcnVzdGMvNGZlODNkODM3ZDRmYjYzZjBjNDllOWJmNWM3NGVhMDdjYjhjZWQyNS9saWJyYXJ5L2FsbG9jL3NyYy9pby9yZWFkLnJzAC93b3Jrc3BhY2Uvc2NyYXRjaC8yNGU0MmUxOTk4ZmUvYnVpbGQvY2FyZ28vcmVnaXN0cnkvc3JjL2luZGV4LmNyYXRlcy5pby0xOTQ5Y2Y4YzZiNWI1NTdmL2JpbmNvZGUtMS4zLjMvc3JjL2RlL3JlYWQucnMAL3dvcmtzcGFjZS9zY3JhdGNoLzI0ZTQyZTE5OThmZS9idWlsZC9jYXJnby9yZWdpc3RyeS9zcmMvaW5kZXguY3JhdGVzLmlvLTE5NDljZjhjNmI1YjU1N2Yvc2VyZGVfanNvbi0xLjAuMTU3L3NyYy9yZWFkLnJzAC9jYXJnby9yZWdpc3RyeS8yNWNkZDU3ZmFlOWYwNDYyL2RsbWFsbG9jLTAuMi4xNC9zcmMvZGxtYWxsb2MucnMAL3dvcmtzcGFjZS9zY3JhdGNoLzI0ZTQyZTE5OThmZS9idWlsZC9jYXJnby9yZWdpc3RyeS9zcmMvaW5kZXguY3JhdGVzLmlvLTE5NDljZjhjNmI1YjU1N2YvYmxvY2stYnVmZmVyLTAuMTAuNC9zcmMvbGliLnJzAC93b3Jrc3BhY2Uvc2NyYXRjaC8yNGU0MmUxOTk4ZmUvYnVpbGQvY2FyZ28vcmVnaXN0cnkvc3JjL2luZGV4LmNyYXRlcy5pby0xOTQ5Y2Y4YzZiNWI1NTdmL2VkMjU1MTktMi4yLjMvc3JjL2xpYi5ycwDACSBtdXN0IGJlIMAQIGJ5dGVzIGluIGxlbmd0aAAQZmxvYXRpbmcgcG9pbnQgYMABYAALY2hhcmFjdGVyIGDAAWAACWludGVnZXIgYMABYAAJYm9vbGVhbiBgwAFgABFzdGFydCBieXRlIGluZGV4IMAmIGlzIG5vdCBhIGNoYXIgYm91bmRhcnk7IGl0IGlzIGluc2lkZSDACCAoYnl0ZXMgwAsgb2Ygc3RyaW5nKQAPZW5kIGJ5dGUgaW5kZXggwCYgaXMgbm90IGEgY2hhciBib3VuZGFyeTsgaXQgaXMgaW5zaWRlIMAIIChieXRlcyDACyBvZiBzdHJpbmcpACZjb3B5X2Zyb21fc2xpY2U6IHNvdXJjZSBzbGljZSBsZW5ndGggKMArKSBkb2VzIG5vdCBtYXRjaCBkZXN0aW5hdGlvbiBzbGljZSBsZW5ndGggKMABKQDACyAob3MgZXJyb3IgwAEpAA1JbnZhbGlkIHNpemUgwCI6IHNpemVzIG11c3QgZml0IGluIGEgdXNpemUgKDAgdG8gwAEpAAEiwAEiAAAAANsPEAB4AAAArgAAABoAAADbDxAAeAAAAJ0AAAAlAAAA2w8QAHgAAAA4AQAAHgAAANsPEAB4AAAANQEAABgAAABkZXZpY2VFcG9jaGlkZW50aXR5aGFuZGxlcG9zdGNvbGxlY3Rpb25yZWxlYXNlZGlzY292ZXJ5am91cm5hbGNvbW1lbnR2b3Rlc29jaWFsbm90aWZpY2F0aW9ucHJpdmF0ZW1vZGVyYXRpb25wdWJsaWMtZmVlZAD9ChAAJwAAACsBAAAaAAAAwyAAAGkCAAD9ChAAJwAAAOYAAAASAAAA/QoQACcAAADnAAAAEAAAAP0KEAAnAAAAgQAAABQAAABmaW1ndXIuaWRlbnRpdHkudjFmaW1ndXIucG9zdC52MWZpbWd1ci5jb2xsZWN0aW9uLnYxZmltZ3VyLnJlbGVhc2UudjFmaW1ndXIuZGlzY292ZXJ5LnYxZmltZ3VyLmNvbW1lbnQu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AH7CgwB946sAMkcnAd2szAC3eP0AfB2eAe3T9RzSGJMAljXnHUW98x1NAQAAAAAAAAAAAAAAAAAAAAAQAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACjeFkDhHLTAL1uFQMOCmoAKcABAJjoeQG7PKADmHHOAf+24gKzDUgBVBAQAHIAAAA+AQAACwAAAFQQEAByAAAAPwEAAAsAAABUEBAAcgAAAGIBAAALAAAAVBAQAHIAAABjAQAACwAAAP///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////wAAAQACAAMABAAFAAYABwAIAAkA//////////////////8KAAsADAANAA4ADwD/////////////////////////////////////////////////////////////////////CgALAAwADQAOAA8A////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////AAAQACAAMABAAFAAYABwAIAAkAD//////////////////6AAsADAANAA4ADwAP////////////////////////////////////////////////////////////////////+gALAAwADQAOAA8AD///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////8hDxAAeAAAABsCAAATAAAAIQ8QAHgAAAAkAgAAPgAAACEPEAB4AAAAIAIAADMAAAAhDxAAeAAAACoCAAA6AAAAIQ8QAHgAAADOAQAAGgAAACEPEAB4AAAAwQEAAEUAAAAhDxAAeAAAAIkCAAAZAAAAKAwQAFsAAADwAAAATQAAAGFzc2VydGlvbiBmYWlsZWQ6IGVkZ2UuaGVpZ2h0ID09IHNlbGYubm9kZS5oZWlnaHQgLSAxAAAAKAwQAFsAAABKBAAACQAAACgMEABbAAAAbAUAACQAAABhc3NlcnRpb24gZmFpbGVkOiBzcmMubGVuKCkgPT0gZHN0LmxlbigpKAwQAFsAAADBBwAABQAAAJ0KEABfAAAAYgIAADMAAABLAxAAYAAAANIBAAAuAAAAKAwQAFsAAAAnBQAAIwAAAGFzc2VydGlvbiBmYWlsZWQ6IGlkeCA8IENBUEFDSVRZKAwQAFsAAADXAgAACQAAAGFzc2VydGlvbiBmYWlsZWQ6IGVkZ2UuaGVpZ2h0ID09IHNlbGYuaGVpZ2h0IC0gMSgMEABbAAAA8AIAAAkAAAAoDBAAWwAAAPQCAAAJAAAAJwAAAAwAAAAEAAAAKAAAACkAAAAqAAAAJwAAAAwAAAAEAAAAKwAAACcAAAAMAAAABAAAACwAAAArAAAAGDMQAC0AAAAuAAAALwAAAC0AAAAwAAAAnQoQAF8AAACeAAAAJAAAAGRlc2NyaXB0aW9uKCkgaXMgZGVwcmVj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TpojYVtEJSGFhyZhhZAvoYVWNMGF+0MhhkdGYYYAYaGGAGjBhjlqAYdAbSGH24wBipKRYYzwryGNKbGBjfyyYY4AvKGPAMzBj7TOAZFG0mGRp9Zhk8zXYZmM2qGZAN/hmZDiwZrQ5AGecezBngDwgaLa9oGrWPqhrgAA4rHgpkK0H7hitK7OorTh6+K0Xu4itQD4YrUe+oK1AACjtUsTw7V6NOO1ANAjtkD8Q7b+/2O2/v+UtgACBgQHAQEBFAEAASYBOAE5BhsEBgsAATwCZQ47AjECDwEcAgEBCwUiBe0BCAICAhYBBwEBAwQCCQICAgQIAQQCAQUCGQIDAQYEAgIWAQcBAgECAQICAQEFBAICAwMBBwQBAQcRCgMBCQEDARYBBwECAQUCCgEDAQMCAQ8EAgwHBwEDAQgCAgIWAQcBAgEFAgkCAgIDBQUEAgEFAhIKAgEGAwMBBAMCAQEBAgMCAwMDDAQFAwMBBAIBBgEOFQUNAQMBFwEQAgkBAwEEBwIBAwECAgQCCgcWAQMBFwEKAQUCCQEDAQQHAgUDAQQCCgEDDA0BAwEzAQMBBgQQAhoBAwESAxgBCQEBAgcDAQQGAQEBCAYKAgMMOgQdJQIBAQEFARgBAQEXAgUBAQEHAQoCBCBIASQEJwEkAQ8BDSXGAQEFAQIAAQQCBwEBAQQCKQEEAiEBBAIHAQEBBAIPATkBBAJDAiADGgZWAgYCAANZBxYJGAkUDA0BAwECDF4CCgYKBhoGWQcrBUYKHwEMBAwEAQMqAgULLAQaBgsDPgJBAR0CCwYKBg4CQQ9NAaYIPAMPAz4FKwILCCsFAAIGAiYCBgIIAQEBAQEBAR8CNQEPAQ4CBgETAgMBCQFlAQwCUQshD4wEABYLFQACAAUtAQEFAQI4BwIOGAkHAQcBBwEHAQcBBwEHAQcBfgIEHBoBWQzWGlABVgJnBSsBXgFWCTABAAM3CQAUuAjeBAEOPAMKBjgIRggMBnQLHgNOAQsEIQE3CQ4CCgJnGBwKBgIGAgYJBwEHAT4CfgIKBgAMFwQxBAACaiYHDAUFGgEFAQEBAgECAQAgKgYzARMBBAQFAYcCAQG+AwYCBgIGAgMDBwEHCgUCDAEaARMBAgEPAg4iewUDBC0DWAENAwEvLoIdAzEPHAQkCR4FKwUeASUEDiqeAgoGJAQkBCgINAsMAQ8BBwECAQsBDwEHAQIDNAwACRYKCBgGASoBDkAGAgEBLAECAwECFwFICAkwEwECBSEDGwUbJjgEFAIyAQIFCAEDAR0CAwQKBwkHQCAnBAwJNgMdAhsFGgcEDAdQSTczDTMHLggKBiYDHQgC0B8BKgEDAgIQBgEmATgIKhYaJhwUFwlOBCQJRAoBAhkHCgY1ARIIJwlgARQLEgEvPgcBAQEEAQ8BCwY7BQoGBAEIAgICFgEHAQIBBQEKAgICAwIBBgEFBwIHAwULCgEBAgEBJgEKAQECAQEEAQoBAggCHVwBBR5ICAqmNgImIkULCgYNEzoGCgYUHBsCDwQXuTxkUwwIAgECCAECAR4BAgIMCQpGCAIuAgsbSAhTDUkHC1UIWCIOCgYJAS0BDgodAyACFgEOSQcBAgEsAwEBAgEJCAoGBgECASUBAgEGBwoGLAQKBgLuGQcRASkDHVUBDzINAGYADAAAYw0ACgAFAAA6AAAHHwEKBFEBCgYeAgYKRgoKAQcBFQUTADrGWwUZAhksSwQ5BxFABQsHCQAkIl9zDQAOMwAEAQcBAgEACQEdAwIBDgUHAABrBQ0DCQcKAggA/QMABhcBAwghAi4CFwl0PPYKAAoyPhQMFAxXCRmHVQFHAQICAQICAgQBDAEBAQcBQQEEAggBBwEcAQQBBQEBAwcBAAEAAgAPBQEPUB0Agg4HNjoBEQIHAQIBBQU+IQFwLQMOAgoEAgAfEToFAQAq1isEAcAfARYIAuAHAQQBAgEPAcUCEClMBAoEAgBETD3CBAEbAQIBAQIBAQoBBAEBAQEGAQQBAQEBAQEDAQIBAQIBAQEBAQEBAQEBAgEBAgQBBwEEAQQBAQEKAREFAwEFARE0AgAsBGQMDwIPAQ8BJQqvNx0NLAQJBwIOBpoAAhEDDQPcBAwEHAQ4CAoGKAgeAgwEAg4JJwAIDgINA0cBAQMSAQ0DDAWTAWcAACAAAQACAA8AAAAAAAUAAAAAAAAAAAADAACDBCAAkQVgAF0ToAASFyAfDCBgH+8sICsqMKArb6ZgLAKo4Cwe++AtAP4gNp7/YDb9AeE2AQohNyQN4TerDmE5LxjhOfMeIUtANOFTHmEhVfBqoVVPbyFWnbyhVgDPoVcn0eFXANphWADgIVuu4qFc7ORhXtDo4V4gAG5g8AH/YABwAAcALQEBAQIBAgEDRgswFRABZQcCBgICAQQjAR4bWws6CQkBGAQBCQEDAQUrAzsJKhgBIDcBAQEECAQBAwcKAh0BOgEBAQIECAEJAQoCGgECAjkBBAIEAgIDAwEeAgMBCwI5AQQFAQIEARQCFgYBAToBAQIBBAgBBQUKAh4BOwEBAQwBCQEoAQMBNwEBAwUDAQQHAgsCHQE6AQICAQEDAwEEBwILAhwCOQIBAQIECAEJAQoCHQFIAQQBAgMBAQgBUQECBwwIYgECCQsHSQIbAQEBAQE3DgEFAQIFCwEkCQFmBAEGAQICAhkCBAMQBA0BAgIGAQ8BAAMABBwDHQIeAkACAQcIAQILCQEtAwEBdQIiAXYDBAIJAQYD2wICAToBAQcBAQEBAggGCgIBMEEPBDAKBAMmCQwCIAQCBjgBAQIDAQEFOAgCApgDAQ0BBwQBBgEDAsZAAAHDIQADjQFgIAAGaQIABAEKIAJQAgABAwEEARkCBQGXAhoSDQEmCBkLAQEsAzABAgQCAgIBJAFDBgICAgIMAQgBLwEzAQEDAgIFAgEBKgIIAe4BAgEEAQABABAQEAACAAHiAZUFAAMBAgUEKAMEAaUCAARBBQACHgUgEEYLMQR7ATYPKQECAgoDMQQCAgcBPQMkBQEIPgEMAjQJAQEIBAIBXwMCBAYBAgGdAQMIFQI5AgEBAQEMAQkBDgcDBUMBAgYBAQIBAQMEAwEBDgJVCAIDAQEXAVEBAgYBAQIBAQIBAusBAgQGAgECGwJVCAIBAQJqAQEBAghlAQEBAgQBBQAJAQL1AQoEBAGQBAICBAEgCigGAgQIAQkGAgMuDQECxgEBAwEByQcBBgEBUhYCBwECAQJ6BgMBAQIBBwEBSAIDAQEBWAEAAgsCNAUFAxcBAAEGDwAMAwMABTsHAAE/BFEBCwIAAgAuAhcAAjwFAwYICAIHHgSUAwsDCAICASACADcEMggBDgEWBQEPAAcBEQIHAQIBBWQBoAcAAT0EAAT+AvMBAgEHAgUBAAdtBwBggPAAAE8DAAAcBmAAXxGgALQX4AALICABZDGgAQD+YAKgvKECc9GhAwAA7gMAEC4EABBfBK0BAAEAAQACAAJVBQAFGgUxEAABABDvAaABTwkABAAIAAAAAAAGAACQCGAADhhgAQsg4AH//iACvRAhAzA0oQOgvCEEc9FhBAEArgSAAP8ErQEABhYBwAExAQACUAEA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AAAAAAAMAAAABAAAAFgAAABZAAAAWgAAADAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAcDRAASwAAAB4KAAApAAAAAAAAAAgAAAAEAAAAUAAAAGVudGl0eSBub3QgZm91bmRwZXJtaXNzaW9uIGRlbmllZGNvbm5lY3Rpb24gcmVmdXNlZGNvbm5lY3Rpb24gcmVzZXRob3N0IHVucmVhY2hhYmxlbmV0d29yayB1bnJlYWNoYWJsZWNvbm5lY3Rpb24gYWJvcnRlZG5vdCBjb25uZWN0ZWRhZGRyZXNzIGluIHVzZWFkZHJlc3Mgbm90IGF2YWlsYWJsZW5ldHdvcmsgZG93bmJyb2tlbiBwaXBlZW50aXR5IGFscmVhZHkgZXhpc3Rzb3BlcmF0aW9uIHdvdWxkIGJsb2Nrbm90IGEgZGlyZWN0b3J5aXMgYSBkaXJlY3RvcnlkaXJlY3Rvcnkgbm90IGVtcHR5cmVhZC1vbmx5IGZpbGVzeXN0ZW0gb3Igc3RvcmFnZSBtZWRpdW1maWxlc3lzdGVtIGxvb3Agb3IgaW5kaXJlY3Rpb24gbGltaXQgKGUuZy4gc3ltbGluayBsb29wKXN0YWxlIG5ldHdvcmsgZmlsZSBoYW5kbGVpbnZhbGlkIGlucHV0IHBhcmFtZXRlcmludmFsaWQgZGF0YXRpbWVkIG91dHdyaXRlIHplcm9ubyBzdG9yYWdlIHNwYWNlc2VlayBvbiB1bnNlZWthYmxlIGZpbGVxdW90YSBleGNlZWRlZGZpbGUgdG9vIGxhcmdlcmVzb3VyY2UgYnVzeWV4ZWN1dGFibGUgZmlsZSBidXN5ZGVhZGxvY2tjcm9zcy1kZXZpY2UgbGluayBvciByZW5hbWV0b28gbWFueSBsaW5rc2ludmFsaWQgZmlsZW5hbWVhcmd1bWVudCBsaXN0IHRvbyBsb25nb3BlcmF0aW9uIGludGVycnVwdGVkdW5zdXBwb3J0ZWR1bmV4cGVjdGVkIGVuZCBvZiBmaWxlb3V0IG9mIG1lbW9yeWluIHByb2dyZXNzdG9vIG1hbnkgb3BlbiBmaWxlc2lucHV0L291dHB1dCBlcnJvcm90aGVyIGVycm9ydW5jYXRlZ29yaXpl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AAEAAAABAAAAXwAAAGtpbmQAAAAABAAAAAQAAABgAAAAbWVzc2FnZUtpbmRFcnJvcgAAAAAIAAAABAAAAGEAAAAweEN1c3RvbWVycm9yMDEyMzQ1Njc4OUFCQ0RFRmZhbHNldHJ1ZQAAHA0QAEsAAABCCwAAJgAAABwNEABLAAAASwsAABoAAABOb3RGb3VuZCBQZXJtaXNzaW9uRGVuaWVkIENvbm5lY3Rpb25SZWZ1c2VkIENvbm5lY3Rpb25SZXNldCBIb3N0VW5yZWFjaGFibGUgTmV0d29ya1VucmVhY2hhYmxlIENvbm5lY3Rpb25BYm9ydGVkIE5vdENvbm5lY3RlZCBBZGRySW5Vc2UgQWRkck5vdEF2YWlsYWJsZSBOZXR3b3JrRG93biBCcm9rZW5QaXBlIEFscmVhZHlFeGlzdHMgV291bGRCbG9jayBOb3RBRGlyZWN0b3J5IElzQURpcmVjdG9yeSBEaXJlY3RvcnlOb3RFbXB0eSBSZWFkT25seUZpbGVzeXN0ZW0gRmlsZXN5c3RlbUxvb3AgU3RhbGVOZXR3b3JrRmlsZUhhbmRsZSBJbnZhbGlkSW5wdXQgSW52YWxpZERhdGEgVGltZWRPdXQgV3JpdGVaZXJvIFN0b3JhZ2VGdWxsIE5vdFNlZWthYmxlIFF1b3RhRXhjZWVkZWQgRmlsZVRvb0xhcmdlIFJlc291cmNlQnVzeSBFeGVjdXRhYmxlRmlsZUJ1c3kgRGVhZGxvY2sgQ3Jvc3Nlc0RldmljZXMgVG9vTWFueUxpbmtzIEludmFsaWRGaWxlbmFtZSBBcmd1bWVudExpc3RUb29Mb25nIEludGVycnVwdGVkIFVuc3VwcG9ydGVkIFVuZXhwZWN0ZWRFb2YgT3V0T2ZNZW1vcnkgSW5Qcm9ncmVzcyBUb29NYW55T3BlbkZpbGVzIElucHV0T3V0cHV0RXJyb3IgT3RoZXIgVW5jYXRlZ29yaXplZAAAAOdWEADpVhAA61YQAAICBwAAAAkAGgAsADwATABfAHEAfgCIAJkApQCwAL4AyQDXAOQA9gAJARgBLwE8AUgBUQFbAWcBcwGBAY4BmwGuAbcBxgHTAeMB9wEDAg8CHQIpAjQCRQJWAlwCEBESEBATEg0OFQwLFRUPDhMmOBkXDAkKEBcODg0UCBsOEBYVCxYNCxMSCxOYUxAAqFMQALlTEADLUxAA21MQAOtTEAD+UxAAEFQQAB1UEAArVBAAQFQQAExUEABXVBAAbFQQAIFUEACQVBAAnlQQALFUEADXVBAAD1UQAChVEAA/VRAAS1UQAFRVEABeVRAAblUQAIVVEACTVRAAoVUQAK5VEADCVRAAylUQAOVVEADzVRAAA1YQABlWEAAuVhAAOVYQAE9WEABcVhAAZ1YQAHpWEACMVhAAl1YQAABB6MPBAAvYA///////////AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEA/w8AAPxYEAA="), c5 = Uint8Array.from(s5, (e) => e.charCodeAt(0));
})), 
// src/index.ts
u5 = /* @__PURE__ */ new Map(), d5 = /* @__PURE__ */ new Map();
function f5(e) {
	if (e) return e;
	if (typeof location > "u") throw Error("Freenet node websocket URL is required outside a browser");
	return (location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/v1/contract/command";
}
async function p5(e) {
	let t = f5(e.wsUrl), n = e.timeoutMs ?? 3e4, r = t + "|" + n, i = u5.get(r);
	if (i) return i;
	let { default: a } = await Promise.resolve().then(() => (a5(), n5)), o = new gh({
		transport: new rh({
			client: null,
			wasm: a,
			wasmHash: cs,
			connect: () => cy(t),
			timeoutMs: n
		}),
		store: new ih(),
		retryAttempts: 2,
		retryBaseMs: 700
	});
	return u5.set(r, o), o;
}
async function m5(e) {
	let t = f5(e.wsUrl), n = e.timeoutMs ?? 45e3, r = t + "|" + n, i = d5.get(r);
	if (i) return i;
	let { default: a } = await Promise.resolve().then(() => (l5(), o5)), o = new e5(new hx({
		wasm: a,
		wasmHash: c3,
		client: null,
		connect: () => cy(t),
		timeoutMs: n
	}));
	return d5.set(r, o), o;
}
function h5(e, t = e.authorId ?? ly.authorId) {
	return {
		conversationId: e.conversationId ?? ly.conversationId,
		authorId: t,
		epoch: e.epoch ?? ly.epoch
	};
}
async function g5(e, t) {
	if (typeof e != "string") return tu(e), {
		reference: e,
		context: h5(t)
	};
	let n = e.trim();
	if (n.startsWith("{")) {
		let e = JSON.parse(n);
		return tu(e), {
			reference: e,
			context: h5(t)
		};
	}
	let r = function(e) {
		let t = String(e || "").trim(), n = t.indexOf("#"), r = n >= 0 ? t.slice(n + 1) : t;
		if (!r) return null;
		if (r.startsWith("i=")) return {
			name: "media",
			token: e2(r.slice(2))
		};
		if (!r.startsWith("/")) return null;
		r = r.slice(1);
		let i = r.indexOf("?"), a = i >= 0 ? r.slice(0, i) : r, o = i >= 0 ? r.slice(i + 1) : "", s = a.split("/").filter(Boolean).map(decodeURIComponent);
		if (s[0] === "p" && s.length === 2) {
			let [e, t] = hy(s[1]);
			return {
				name: "post",
				authorId: e,
				postId: t
			};
		}
		if (s[0] === "i" && s.length === 2) return e2(s[1]), {
			name: "media",
			token: s[1]
		};
		if (s[0] === "u" && s.length === 2) return py(s[1], "identity id"), {
			name: "identity",
			identityId: s[1]
		};
		if (s[0] === "tag" && s.length === 2) {
			if (!fy.test(s[1])) throw new f("INVALID", "Invalid tag");
			return {
				name: "tag",
				tag: s[1]
			};
		}
		if (s[0] === "c" && s.length === 2) {
			let [e, t] = hy(s[1]);
			return {
				name: "collection",
				owner: e,
				collectionId: t
			};
		}
		return s[0] === "search" && s.length === 1 ? {
			name: "search",
			query: new URLSearchParams(o).get("q") ?? ""
		} : s[0] === "following" && s.length === 1 ? { name: "following" } : s[0] === "trending" && s.length === 1 ? { name: "trending" } : null;
	}(n);
	if (r?.name === "post") {
		let e = await (t.social ?? await m5(t)).readPost(r.authorId, r.postId);
		if (!e) throw Error("Freeimg post not found");
		if (e.status === "deleted") throw Error("Freeimg post was deleted");
		let n = Array.isArray(e.items) ? e.items : [], i = (n.find((e) => e && e.reference && (e.kind === "image" || e.kind === "gif")) ?? n[0])?.reference;
		if (!i || typeof i != "object") throw Error("Freeimg post has no image reference");
		return tu(i), {
			reference: i,
			context: h5(t, r.authorId)
		};
	}
	let i = r?.name === "media" ? r.token : n;
	if (r && r.name !== "media") throw Error("Unsupported Freeimg link");
	return {
		reference: _y(i),
		context: h5(t)
	};
}
async function _5(e, t = {}) {
	let { reference: n, context: r } = await g5(e, t), i = await (t.media ?? await p5(t)).download(n, r, t.signal), a = URL.createObjectURL(new Blob([i.bytes], { type: i.manifest.mime }));
	return {
		url: a,
		bytes: i.bytes,
		mime: i.manifest.mime,
		width: i.manifest.width ?? null,
		height: i.manifest.height ?? null,
		size: i.bytes.length,
		reference: n,
		revoke: () => URL.revokeObjectURL(a)
	};
}
export { _5 as loadFreeimgImage };
