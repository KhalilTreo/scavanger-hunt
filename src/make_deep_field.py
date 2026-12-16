"""
Makes the "deep field" image for the brightness level.

The answer is drawn in pixels only a few steps brighter than black, so it's
invisible on screen until someone turns the brightness or exposure way up.

Usage (from the riddle-game folder):
    pip install pillow numpy
    python tools/make_deep_field.py PHOTON
    python tools/make_deep_field.py PHOTON --preview   # also saves a brightened copy to check

Writes src/assets/levels/l11-a.png
"""
import argparse
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 800, 500
TEXT_LEVEL = 4      # how much brighter the hidden letters are (0-255). Keep it under ~6.
OUT = os.path.join('src', 'assets', 'levels', 'l11-a.png')

FONTS = [  # first one that exists is used
    'C:/Windows/Fonts/arialbd.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    '/System/Library/Fonts/Supplemental/Arial Bold.ttf',
]


def load_font(size):
    for f in FONTS:
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default(size)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('word')
    ap.add_argument('--preview', action='store_true')
    ap.add_argument('--seed', type=int, default=11)
    args = ap.parse_args()
    rng = np.random.default_rng(args.seed)

    # 1. Near-black sky with faint grain (values 0-3), so the letters
    #    don't sit on a perfectly flat black that would make edges obvious.
    sky = rng.integers(0, 4, size=(H, W)).astype(np.float32)

    # 2. The hidden word, slightly brighter than the sky.
    word = args.word.upper()
    size = 160
    font = load_font(size)
    mask_img = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(mask_img)
    while d.textlength(word, font=font) > W * 0.85 and size > 40:
        size -= 8
        font = load_font(size)
    box = d.textbbox((0, 0), word, font=font)
    x = (W - (box[2] - box[0])) / 2 - box[0]
    y = (H - (box[3] - box[1])) / 2 - box[1]
    d.text((x, y), word, fill=255, font=font)
    mask = np.asarray(mask_img.filter(ImageFilter.GaussianBlur(1)), dtype=np.float32) / 255
    # Only some of the letter pixels are raised (a speckle pattern), which keeps
    # the letters' average brightness extra close to the sky around them.
    speckle = rng.random((H, W)) < 0.6
    sky = np.where((mask > 0.5) & speckle, sky + TEXT_LEVEL - 1, sky)

    # 3. Tinted base: a very dark navy, still far too dark to show the text.
    rgb = np.stack([sky * 0.85, sky * 0.9, sky * 1.15], axis=-1)

    # 4. Stars: these are what players actually see.
    stars = Image.new('RGB', (W, H), (0, 0, 0))
    sd = ImageDraw.Draw(stars)
    for _ in range(260):
        sx, sy = rng.uniform(0, W), rng.uniform(0, H)
        b = int(rng.choice([60, 90, 120, 160, 220], p=[.35, .25, .2, .12, .08]))
        tint = rng.choice([(1, 1, 1), (0.8, 0.9, 1), (1, 0.92, 0.8)])
        col = tuple(int(b * t) for t in tint)
        r = 0.6 if b < 150 else 1.2
        sd.ellipse((sx - r, sy - r, sx + r, sy + r), fill=col)
    for _ in range(6):  # a few bright ones with a soft glow
        sx, sy = rng.uniform(40, W - 40), rng.uniform(40, H - 40)
        glow = Image.new('RGB', (W, H), (0, 0, 0))
        gd = ImageDraw.Draw(glow)
        gd.ellipse((sx - 6, sy - 6, sx + 6, sy + 6), fill=(70, 80, 110))
        glow = glow.filter(ImageFilter.GaussianBlur(5))
        stars = Image.fromarray(np.maximum(np.asarray(stars), np.asarray(glow)))
        ImageDraw.Draw(stars).ellipse((sx - 1.6, sy - 1.6, sx + 1.6, sy + 1.6), fill=(255, 255, 255))
    rgb = np.maximum(rgb, np.asarray(stars, dtype=np.float32))

    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), 'RGB')
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    img.save(OUT, optimize=True)
    print('wrote', OUT)

    if args.preview:
        bright = np.clip(np.asarray(img, dtype=np.float32) * 30, 0, 255).astype(np.uint8)
        p = OUT.replace('.png', '-preview-brightened.png')
        Image.fromarray(bright).save(p)
        print('wrote', p, '(for checking only; do not publish)')


if __name__ == '__main__':
    main()
