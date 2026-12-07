#!/usr/bin/env python3
"""兼容入口：生成带版本号的离线 HTML 与中文别名。"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from offline_builder import main  # noqa: E402

if __name__ == "__main__":
    raise SystemExit(main())
