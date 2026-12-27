"""Copy a standalone example or a single importable module. Never overwrite project files."""
from pathlib import Path
from shutil import copytree
import argparse

src = Path(__file__).resolve().parents[1] / 'assets' / 'wayfarer'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('destination', type=Path, help='New directory or new JS file with --module')
modes = parser.add_mutually_exclusive_group()
modes.add_argument('--wild', action='store_true', help='Export the Grotto techniques module')
modes.add_argument('--module', action='store_true', help='Use the game’s existing three dependency')
args = parser.parse_args()
dest = args.destination
if dest.exists() or dest.is_symlink():
    parser.error(f'{dest} already exists. Choose a new path.')
if args.module or args.wild:
    if dest.suffix not in {'.js', '.mjs'}:
        parser.error('Choose a .js or .mjs file')
    dest.parent.mkdir(parents=True, exist_ok=True)
    with dest.open('xb') as out:
        out.write((src / ('wild.js' if args.wild else 'kit.js')).read_bytes())
else:
    copytree(src, dest)
print(dest.resolve())
