"""Optional one-time subsetting. Run after expanding the Chinese copy (fonttools + brotli)."""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
import shutil

web = Path("public")
source = Path("src")
for name, short in [("ma-shan-zheng", "brush"), ("zcool-xiaowei", "song")]:
    path = Path("node_modules/@fontsource") / name
    src = path / "files" / (name + "-chinese-simplified-400-normal.woff2")
    font = TTFont(src)
    options = subset.Options()
    options.flavor = "woff2"
    select = subset.Subsetter(options)
    text = " ".join(p.read_text(encoding="utf-8") for p in source.rglob("*.ts*")
                    if short == "song" or p.name in {"Hud.tsx", "Dialogs.tsx"} or "realms" in p.parts)
    select.populate(unicodes={ord(c) for c in text if ord(c) > 255})
    select.subset(font)
    font.save(web / (short + ".woff2"))
    shutil.copyfile(path / "LICENSE", web / (short + "-license.txt"))
