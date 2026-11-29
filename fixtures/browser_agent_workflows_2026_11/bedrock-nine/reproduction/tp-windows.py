"""Use a Windows-legal ISO timestamp for the workspace directory. Scoring and reporting use the native CLI."""
import sys
from trap.cli import app
from trap.workspace.store import Workspace

def windows_run_id(self, started_at):
    name = started_at.strftime("%Y%m%dT%H%M%S.%f%z")
    if (self.solution_task_alias_dir / name).exists():
        raise FileExistsError(name)
    return name

Workspace.new_run_id = windows_run_id
sys.exit(app())
