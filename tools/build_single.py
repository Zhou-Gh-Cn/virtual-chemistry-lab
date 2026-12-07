#!/usr/bin/env python3
"""兼容入口：历史上用于生成单文件版，现在复用 offline_builder。"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from offline_builder import main  # noqa: E402

if __name__ == "__main__":
    raise SystemExit(main())
