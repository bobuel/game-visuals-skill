"""Compare matching game captures. Requires Pillow."""
import argparse
import json
from PIL import Image, ImageChops, ImageStat

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("before")
parser.add_argument("after")
parser.add_argument("--crop", type=int, nargs=4)
args = parser.parse_args()
images = [Image.open(p).convert("RGB") for p in (args.before, args.after)]
if images[0].size != images[1].size:
    parser.error("Use the same capture dimensions")
w, h = images[0].size
if args.crop:
    x, y, right, bottom = args.crop
    if not (0 <= x < right <= w and 0 <= y < bottom <= h):
        parser.error("Crop must lie inside both captures")
    images = [im.crop(args.crop) for im in images]

def metrics(im):
    gray = im.convert("L")
    hist = gray.histogram()
    stats = ImageStat.Stat(gray)
    return dict(mean=round(stats.mean[0], 2), spread=round(stats.stddev[0], 2),
                near_black_pct=round(100*sum(hist[:6])/sum(hist), 2),
                near_white_pct=round(100*sum(hist[250:])/sum(hist), 2))

diff = ImageStat.Stat(ImageChops.difference(*images))
print(json.dumps(dict(before=metrics(images[0]), after=metrics(images[1]),
                      mean_absolute_rgb_change=round(sum(diff.mean)/3, 2)), indent=2))
