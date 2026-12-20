// Image import and color tint helpers for outer shell & inner slime DIY.
// Guard DOM-only APIs so mini-game runtimes (WeChat/Douyin) stay safe.
function _parseDiyHex(hex) {
 if (!hex) return null;
 const clean = String(hex).trim().replace(/^#/, '');
 if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
 return [
  parseInt(clean.slice(0, 2), 16),
  parseInt(clean.slice(2, 4), 16),
  parseInt(clean.slice(4, 6), 16)
 ];
}

function _drawCoverImage(c, src, dx, dy, dw, dh) {
 if (!src || !dw || !dh) return false;
 const sw = src.naturalWidth || src.width || 0;
 const sh = src.naturalHeight || src.height || 0;
 if (!sw || !sh) return false;
 const srcRatio = sw / sh;
 const dstRatio = dw / dh;
 let sx = 0, sy = 0, cw = sw, ch = sh;
 if (srcRatio > dstRatio) {
  cw = sh * dstRatio;
  sx = (sw - cw) * 0.5;
 } else if (srcRatio < dstRatio) {
  ch = sw / dstRatio;
  sy = (sh - ch) * 0.5;
 }
 c.imageSmoothingEnabled = true;
 try { c.imageSmoothingQuality = 'high'; } catch (_) {}
 c.drawImage(src, sx, sy, cw, ch, dx, dy, dw, dh);
 return true;
}

function loadImageToCanvas(file, targetSize, cb) {
 if (!file || typeof FileReader === 'undefined' || typeof Image === 'undefined') return;
 const done = typeof cb === 'function' ? cb : () => {};
 const size = max(16, Math.round(targetSize || S));
 const reader = new FileReader();
 reader.onerror = () => done(null, '');
 reader.onload = () => {
  const img = new Image();
  img.onerror = () => done(null, '');
  img.onload = () => {
   try {
    const cv = typeof document !== 'undefined' ? document.createElement('canvas') : makeCanvas();
    cv.width = size;
    cv.height = size;
    const ctx = cv.getContext('2d');
    if (!_drawCoverImage(ctx, img, 0, 0, size, size)) {
     done(null, '');
     return;
    }
    let thumbUrl = '';
    try {
     const thumbSize = min(128, size);
     const tv = typeof document !== 'undefined' ? document.createElement('canvas') : makeCanvas();
     tv.width = thumbSize;
     tv.height = thumbSize;
     const tctx = tv.getContext('2d');
     _drawCoverImage(tctx, cv, 0, 0, thumbSize, thumbSize);
     thumbUrl = tv.toDataURL('image/png');
    } catch (_) {
     thumbUrl = '';
    }
    done(cv, thumbUrl);
   } catch (_) {
    done(null, '');
   }
  };
  img.src = reader.result;
 };
 try {
  reader.readAsDataURL(file);
 } catch (_) {
  done(null, '');
 }
}

function applyShellDiy(baseFoodEl, outFoodLayer, diy) {
 const outEl = outFoodLayer.el;
 const c = outFoodLayer.c;
 const w = outEl.width;
 const h = outEl.height;
 c.save();
 c.setTransform(1, 0, 0, 1, 0, 0);
 c.globalAlpha = 1;
 c.globalCompositeOperation = 'source-over';
 c.clearRect(0, 0, w, h);
 if (baseFoodEl) c.drawImage(baseFoodEl, 0, 0, w, h);

 const hasImg = !!(diy && diy.shellImg);
 const rgb = diy && diy.shellHex ? _parseDiyHex(diy.shellHex) : null;

 if (hasImg) {
  c.globalCompositeOperation = 'source-atop';
  _drawCoverImage(c, diy.shellImg, 0, 0, w, h);

  // Subtle 3D studio bevel lighting keeps imported photos sculptural and tactile.
  c.globalAlpha = 1;
  c.fillStyle = radial(
   c, w * 0.30, h * 0.26, w * 0.54,
   'rgba(255,250,235,0.28)', 'rgba(255,244,220,0.08)', 'rgba(255,244,220,0)'
  );
  c.fillRect(0, 0, w, h);

  c.fillStyle = radial(
   c, w * 0.72, h * 0.76, w * 0.62,
   'rgba(36,18,8,0.28)', 'rgba(36,18,8,0.10)', 'rgba(36,18,8,0)'
  );
  c.fillRect(0, 0, w, h);

  c.fillStyle = lin(
   c, w * 0.14, h * 0.12, w * 0.86, h * 0.88,
   'rgba(255,252,244,0.20)', 'rgba(255,255,255,0)', 'rgba(32,14,5,0.22)'
  );
  c.fillRect(0, 0, w, h);

  // Crisp upper-left inner rim sheen.
  shine(c, w * 0.34, h * 0.27, w * 0.15, h * 0.044, 0.34, -0.52);
  shine(c, w * 0.68, h * 0.73, w * 0.11, h * 0.032, 0.14, -0.52);
 }

 if (rgb) {
  const [r, g, b] = rgb;
  const col = 'rgb(' + r + ',' + g + ',' + b + ')';
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  // Multiply on a scratch layer masked to silhouette alpha so background stays clean.
  const tmpEl = makeCanvas();
  tmpEl.width = w;
  tmpEl.height = h;
  const tc = tmpEl.getContext('2d');
  tc.drawImage(outEl, 0, 0, w, h);
  tc.globalCompositeOperation = 'multiply';
  tc.fillStyle = col;
  tc.fillRect(0, 0, w, h);
  tc.globalCompositeOperation = 'destination-in';
  tc.drawImage(outEl, 0, 0, w, h);

  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = hasImg ? 0.48 : 0.58;
  c.drawImage(tmpEl, 0, 0, w, h);

  // Soft color wash lifts pastel tints even on darker crusts without flattening depth.
  c.globalAlpha = luma > 0.62 ? (hasImg ? 0.30 : 0.42) : (hasImg ? 0.24 : 0.30);
  c.fillStyle = col;
  c.fillRect(0, 0, w, h);

  // Preserve warm highlight bounce so tinted shells keep rich 3D form.
  c.globalAlpha = 1;
  c.fillStyle = radial(
   c, w * 0.31, h * 0.25, w * 0.44,
   'rgba(255,252,245,0.22)', 'rgba(255,248,236,0.06)', 'rgba(255,248,236,0)'
  );
  c.fillRect(0, 0, w, h);

  if (tmpEl.dispose) tmpEl.dispose();
 }

 c.globalAlpha = 1;
 c.globalCompositeOperation = 'source-over';
 c.restore();
 return c.getImageData(0, 0, w, h).data;
}

function applyInnerDiy(baseInsideData, diy) {
 if (!diy || (!diy.innerImg && !diy.fillHex)) return baseInsideData;
 const rgb = diy.fillHex ? _parseDiyHex(diy.fillHex) : null;
 if (!diy.innerImg && !rgb) return baseInsideData;

 const tmp = layer(1);
 const c = tmp.c;
 c.save();
 c.globalAlpha = 1;
 c.globalCompositeOperation = 'source-over';

 if (diy.innerImg) {
  _drawCoverImage(c, diy.innerImg, 0, 0, S, S);
  if (rgb) {
   c.fillStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0.34)';
   c.fillRect(0, 0, S, S);
  }
  c.fillStyle = radial(
   c, S * 0.34, S * 0.30, S * 0.62,
   'rgba(255,255,255,0.16)', 'rgba(255,255,255,0.02)', 'rgba(28,12,6,0.14)'
  );
  c.fillRect(0, 0, S, S);
 } else {
  const [r, g, b] = rgb;
  const col = 'rgb(' + r + ',' + g + ',' + b + ')';
  if (baseInsideData && baseInsideData.length === S * S * 4) {
   const im = pixels(c, S, S);
   im.data.set(baseInsideData);
   c.putImageData(im, 0, 0);
  } else {
   c.fillStyle = col;
   c.fillRect(0, 0, S, S);
  }

  // Feature-detect 'color' blend cleanly for cross-platform mini-game safety.
  c.globalCompositeOperation = 'color';
  if (c.globalCompositeOperation === 'color') {
   c.globalAlpha = 0.66;
   c.fillStyle = col;
   c.fillRect(0, 0, S, S);
  }
  c.globalCompositeOperation = 'multiply';
  c.globalAlpha = 0.44;
  c.fillStyle = col;
  c.fillRect(0, 0, S, S);

  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 0.36;
  c.fillStyle = col;
  c.fillRect(0, 0, S, S);

  // Silky glossy slime inner sheen gradient.
  c.globalAlpha = 1;
  c.fillStyle = radial(
   c, S * 0.36, S * 0.31, S * 0.56,
   'rgba(255,255,255,0.22)', 'rgba(255,255,255,0.04)', 'rgba(24,10,4,0.18)'
  );
  c.fillRect(0, 0, S, S);
 }

 c.globalAlpha = 1;
 c.globalCompositeOperation = 'source-over';
 c.restore();
 const d = c.getImageData(0, 0, S, S).data;
 if (tmp.el.dispose) tmp.el.dispose();
 return d;
}
