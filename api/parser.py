import json
import os
import glob
import re

# Template filenames whose stem doesn't match their torch_judge task module name
TASK_ID_ALIASES = {
    "multihead_attention": "mha",
}

CATEGORY_SHORT_NAMES = {
    '🧱 Fundamentals — "Implement X from scratch"': "🧱 Fundamentals",
}


def _strip_colab_badge(source: list[str]) -> str:
    filtered = [line for line in source if "![Open In Colab]" not in line]
    return "".join(filtered).strip()


def _is_colab_install_cell(code: str) -> bool:
    return "import google.colab" in code and "torch-judge" in code


def _is_submit_cell(code: str) -> bool:
    return "torch_judge" in code and "check(" in code


def parse_notebook_template(filepath: str) -> dict:
    """Parse a template notebook for description, imports, starter code, and debug code."""
    try:
        with open(filepath, "r", encoding="utf-8") as f:
            nb = json.load(f)

        description = ""
        import_cells: list[str] = []
        impl_code = ""
        debug_cells: list[str] = []
        seen_impl = False

        for cell in nb.get("cells", []):
            cell_type = cell.get("cell_type")
            source = cell.get("source", [])
            if cell_type == "markdown":
                if not description:
                    description = _strip_colab_badge(source)
            elif cell_type == "code":
                source_str = "".join(source).strip()
                if not source_str or _is_colab_install_cell(source_str):
                    continue
                if "# ✏️ YOUR IMPLEMENTATION HERE" in source_str:
                    impl_code = source_str
                    seen_impl = True
                elif not seen_impl:
                    import_cells.append(source_str)
                elif not _is_submit_cell(source_str):
                    debug_cells.append(source_str)

        imports_block = "\n\n".join(import_cells).strip()
        if not imports_block:
            imports_block = "import torch"

        initial_code = f"{imports_block}\n\n{impl_code}" if impl_code else imports_block
        debug_code = "\n\n".join(debug_cells).strip()

        return {
            "description": description,
            "initial_code": initial_code,
            "debug_code": debug_code,
        }
    except Exception as e:
        print(f"Error parsing {filepath}: {e}")
        return {
            "description": "Error loading description.",
            "initial_code": "# Error loading template code.",
            "debug_code": "",
        }


def parse_solution_notebook(filepath: str) -> dict:
    """Parse a reference solution notebook for notes and solution code."""
    try:
        with open(filepath, "r", encoding="utf-8") as f:
            nb = json.load(f)

        notes = ""
        import_cells: list[str] = []
        solution_code = ""
        seen_solution = False

        for cell in nb.get("cells", []):
            cell_type = cell.get("cell_type")
            source = cell.get("source", [])
            if cell_type == "markdown":
                if not notes:
                    notes = _strip_colab_badge(source)
            elif cell_type == "code":
                source_str = "".join(source).strip()
                if not source_str or _is_colab_install_cell(source_str):
                    continue
                if "SOLUTION" in source_str and not seen_solution:
                    solution_code = source_str
                    seen_solution = True
                elif not seen_solution:
                    import_cells.append(source_str)

        imports_block = "\n\n".join(import_cells).strip()
        full_solution = (
            f"{imports_block}\n\n{solution_code}"
            if imports_block and solution_code
            else (solution_code or imports_block)
        )

        return {
            "solution_notes": notes,
            "solution_code": full_solution,
        }
    except Exception as e:
        print(f"Error parsing solution {filepath}: {e}")
        return {
            "solution_notes": "",
            "solution_code": "",
        }


def parse_welcome_categories(templates_dir: str = "../templates") -> dict[str, dict]:
    """Extract official topic category and ordering from 00_welcome.ipynb."""
    base_dir = os.path.dirname(os.path.abspath(__file__))
    welcome_path = os.path.join(base_dir, templates_dir, "00_welcome.ipynb")
    if not os.path.exists(welcome_path):
        return {}

    try:
        with open(welcome_path, "r", encoding="utf-8") as f:
            nb = json.load(f)
    except Exception as e:
        print(f"Error parsing welcome categories: {e}")
        return {}

    md_blocks = [
        "".join(cell.get("source", []))
        for cell in nb.get("cells", [])
        if cell.get("cell_type") == "markdown"
    ]
    md = "\n".join(md_blocks)

    mapping: dict[str, dict] = {}
    current_category = "✨ Custom"
    cat_order = -1
    item_order = 0

    for line in md.splitlines():
        if line.startswith("### "):
            raw_cat = line[4:].strip()
            current_category = CATEGORY_SHORT_NAMES.get(raw_cat, raw_cat)
            cat_order += 1
            item_order = 0
        elif line.startswith("|") and "[Open](" in line:
            match = re.search(r"\[Open\]\((\d+)_([^.)]+)\.ipynb\)", line)
            if match:
                raw_id = match.group(2)
                task_id = TASK_ID_ALIASES.get(raw_id, raw_id)
                mapping[task_id] = {
                    "category": current_category,
                    "category_order": cat_order,
                    "order": item_order,
                }
                item_order += 1

    return mapping


def get_all_templates(templates_dir: str = "../templates") -> dict:
    """Return a dict mapping task_id -> template metadata (description, initial_code, debug_code)."""
    templates = {}
    base_dir = os.path.dirname(os.path.abspath(__file__))
    templates_path = os.path.join(base_dir, templates_dir)

    for filepath in sorted(glob.glob(os.path.join(templates_path, "*.ipynb"))):
        filename = os.path.basename(filepath)
        if filename == "00_welcome.ipynb":
            continue

        match = re.match(r"^\d+_(.+)\.ipynb$", filename)
        if match:
            task_id = match.group(1)
            task_id = TASK_ID_ALIASES.get(task_id, task_id)
            templates[task_id] = parse_notebook_template(filepath)

    return templates


def get_all_solutions(solutions_dir: str = "../solutions") -> dict:
    """Return a dict mapping task_id -> solution metadata (solution_code, solution_notes)."""
    solutions = {}
    base_dir = os.path.dirname(os.path.abspath(__file__))
    solutions_path = os.path.join(base_dir, solutions_dir)

    for filepath in sorted(glob.glob(os.path.join(solutions_path, "*_solution.ipynb"))):
        filename = os.path.basename(filepath)
        match = re.match(r"^\d+_(.+)_solution\.ipynb$", filename)
        if match:
            task_id = match.group(1)
            task_id = TASK_ID_ALIASES.get(task_id, task_id)
            solutions[task_id] = parse_solution_notebook(filepath)

    return solutions


if __name__ == "__main__":
    res = get_all_templates()
    sols = get_all_solutions()
    cats = parse_welcome_categories()
    print(f"Loaded {len(res)} templates, {len(sols)} solutions, {len(cats)} categorized tasks.")
