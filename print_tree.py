
import os
import sys

# Enable UTF-8 output
sys.stdout.reconfigure(encoding="utf-8")

EXCLUDED_DIRS = {
    ".git",
    "node_modules",
    "venv",
    ".venv",
    "__pycache__",
    "chroma_data",
    "dist",
    "build",
    "migrations",
    "__init__.py"
}

def print_tree(root, prefix=""):
    entries = sorted(os.listdir(root))

    entries = [
        entry for entry in entries
        if entry not in EXCLUDED_DIRS
    ]

    for index, entry in enumerate(entries):
        path = os.path.join(root, entry)
        is_last = index == len(entries) - 1

        connector = "└── " if is_last else "├── "
        print(prefix + connector + entry)

        if os.path.isdir(path):
            extension = "    " if is_last else "│   "
            print_tree(path, prefix + extension)


print(os.path.basename(os.getcwd()))
print_tree(os.getcwd())
