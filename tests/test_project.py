import inspect
from pathlib import Path

from lektor.project import Project


def test_Project_files_sharing_a_tree_have_separate_caches(tmp_path: Path) -> None:
    first_file = tmp_path / "public.lektorproject"
    second_file = tmp_path / "preview.lektorproject"
    for project_file in (first_file, second_file):
        project_file.write_text("[project]\nname = Site\n")

    first = Project.from_file(first_file)
    second = Project.from_file(second_file)
    assert first.tree == second.tree
    assert first.id != second.id
    assert first.get_output_path() != second.get_output_path()
    assert first.get_package_cache_path() != second.get_package_cache_path()


def test_Project_id_depends_on_content_tree(tmp_path: Path) -> None:
    project_file = tmp_path / "site.lektorproject"
    project_file.touch()
    original = Project.from_file(project_file)

    (tmp_path / "other").mkdir()
    project_file.write_text("[project]\npath = other\n")
    assert Project.from_file(project_file).id != original.id


def test_Project_get_output_path(tmp_path: Path) -> None:
    project_file = tmp_path / "test.lektorproject"
    project_file.touch()
    project = Project.from_file(project_file)
    assert Path(project.get_output_path()).parts[-2:] == ("builds", project.id)


def test_Project_get_output_path_is_relative_to_project_file(tmp_path: Path) -> None:
    tree = tmp_path / "tree"
    tree.mkdir()
    project_file = tmp_path / "test.lektorproject"
    project_file.write_text(
        inspect.cleandoc(
            """[project]
            path = tree
            output_path = htdocs
            """
        )
    )

    project = Project.from_file(project_file)
    assert project.get_output_path() == str(tmp_path / "htdocs")
