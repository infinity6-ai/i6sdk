"""Module execution entry point."""

try:
    from .main import main
except (ImportError, ValueError):
    from main import main

if __name__ == "__main__":
    main()
