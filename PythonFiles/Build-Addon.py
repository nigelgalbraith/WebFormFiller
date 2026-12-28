"""
===================================================
FIREFOX ADD-ON BUILDER
===================================================

This program creates a Firefox extension ZIP package.

---------------------------------------------------
HOW TO USE
---------------------------------------------------

1. Configure INCLUDE_FILES.
2. Configure INCLUDE_DIRECTORIES.
3. Configure the output and compression settings.
4. Run the script.

---------------------------------------------------
PROCESS
---------------------------------------------------

1. Read the manifest version.
2. Collect the specified files and directories.
3. Compress the collected files.
4. Display the build results.

---------------------------------------------------
DEPENDENCIES
---------------------------------------------------

Python standard library.
No additional packages required.

---------------------------------------------------
NOTES
---------------------------------------------------

The generated package is unsigned.
Existing packages of the same version are overwritten.

===================================================
"""

#========
# IMPORTS
#========

import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED


#==========
# CONSTANTS
#==========

PROJECT_ROOT = Path(__file__).resolve().parent.parent
OUTPUT_DIR = PROJECT_ROOT / "dist"
PACKAGE_NAME = "WebFormFiller"
MANIFEST_FILE = "manifest.json"
MANIFEST_VERSION_KEY = "version"
PACKAGE_EXTENSION = ".zip"
COMPRESSION = ZIP_DEFLATED
COMPRESSION_LEVEL = 9
ENCODING = "utf-8-sig"

INCLUDE_FILES = (
    MANIFEST_FILE,
    "index.html",
    "LICENSE",
    "README.md",
    "USER_GUIDE.md",
    "CONFIGURATION.md"
)

INCLUDE_DIRECTORIES = (
    "css",
    "extension",
    "js",
    "images/favicon/optimized",
    "images/icons/optimized"
)


#================
# FILE COLLECTION
#================

def collect_files(project_root, include_files, include_directories):
    """Collect files from the specified files and directories."""
    files = []
    for filename in include_files:
        path = project_root / filename
        if not path.is_file():
            raise FileNotFoundError(f"File not found: {path}")
        files.append(path)
    for dirname in include_directories:
        directory = project_root / dirname
        if not directory.is_dir():
            raise FileNotFoundError(f"Directory not found: {directory}")
        files.extend(
            path for path in directory.rglob("*")
            if path.is_file()
        )
    return sorted(set(files))


#===================
# PACKAGE GENERATION
#===================

def create_archive(project_root, files, output_path, compression, compression_level):
    """Compress the collected files into a ZIP archive."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(
        output_path,
        "w",
        compression=compression,
        compresslevel=compression_level
    ) as archive:
        for path in files:
            relative_path = path.relative_to(project_root).as_posix()
            archive.write(path, relative_path)
            print(f"[ADDED] {relative_path}")


#=====
# MAIN
#=====

def main():
    """Run the file collection and package generation process."""
    print("===================================================")
    print("FIREFOX ADD-ON BUILDER")
    print("===================================================")
    print(f"Project directory: {PROJECT_ROOT}")
    print(f"Output directory:  {OUTPUT_DIR}")
    print()
    # Read manifest
    print("Reading manifest...")
    with (PROJECT_ROOT / MANIFEST_FILE).open("r", encoding=ENCODING) as file:
        manifest = json.load(file)
    version = manifest[MANIFEST_VERSION_KEY]
    output_path = OUTPUT_DIR / f"{PACKAGE_NAME}-{version}{PACKAGE_EXTENSION}"
    print(f"Application: {PACKAGE_NAME}")
    print(f"Version:     {version}")
    print(f"Package:     {output_path.name}")
    print()
    # Collect files
    print("========= Collecting files =========")
    files = collect_files(
        PROJECT_ROOT,
        INCLUDE_FILES,
        INCLUDE_DIRECTORIES
    )
    print(f"Files collected: {len(files)}")
    print()
    # Create archive
    print("========= Creating archive =========")
    create_archive(
        PROJECT_ROOT,
        files,
        output_path,
        COMPRESSION,
        COMPRESSION_LEVEL
    )
    print()
    # Display results
    print("===================================================")
    print("BUILD COMPLETE")
    print("===================================================")
    print(f"Package:  {output_path.name}")
    print(f"Location: {output_path.parent}")
    print(f"Files:    {len(files)}")
    print(f"Size:     {output_path.stat().st_size / 1024:.2f} KiB")
    print("Status:   Unsigned")
    print("===================================================")


if __name__ == "__main__":
    main()