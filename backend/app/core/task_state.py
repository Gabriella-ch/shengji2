import json
import os
from dataclasses import dataclass, asdict
from datetime import datetime
from typing import Literal, Optional, Dict

from app.core.config import settings


TaskStatus = Literal["queued", "running", "completed", "failed", "timeout"]


@dataclass
class TaskRecord:
    prompt_id: str
    project_id: Optional[str]
    client_id: str
    status: TaskStatus
    created_at: str
    started_at: Optional[str] = None
    finished_at: Optional[str] = None
    error: Optional[str] = None


class TaskStateStore:
    """
    简单的任务状态存储（JSON 文件 + 内存缓存）
    用于幂等保护和状态回放。
    """

    def __init__(self) -> None:
        self.root = os.path.join(settings.STORAGE_PATH, "task_state")
        os.makedirs(self.root, exist_ok=True)
        self._cache: Dict[str, TaskRecord] = {}

    def _path_for(self, prompt_id: str) -> str:
        return os.path.join(self.root, f"{prompt_id}.json")

    def get(self, prompt_id: str) -> Optional[TaskRecord]:
        if prompt_id in self._cache:
            return self._cache[prompt_id]

        path = self._path_for(prompt_id)
        if not os.path.exists(path):
            return None

        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
        record = TaskRecord(**data)
        self._cache[prompt_id] = record
        return record

    def save(self, record: TaskRecord) -> None:
        self._cache[record.prompt_id] = record
        path = self._path_for(record.prompt_id)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(asdict(record), f, ensure_ascii=False, indent=2)

    def mark_queued(self, prompt_id: str, project_id: Optional[str], client_id: str) -> TaskRecord:
        now = datetime.utcnow().isoformat()
        record = TaskRecord(
            prompt_id=prompt_id,
            project_id=project_id,
            client_id=client_id,
            status="queued",
            created_at=now,
        )
        self.save(record)
        return record

    def mark_running(self, prompt_id: str) -> TaskRecord:
        record = self.get(prompt_id)
        if not record:
            # 如果不存在，补上一条记录
            record = TaskRecord(
                prompt_id=prompt_id,
                project_id=None,
                client_id="unknown",
                status="running",
                created_at=datetime.utcnow().isoformat(),
            )
        record.status = "running"
        record.started_at = datetime.utcnow().isoformat()
        self.save(record)
        return record

    def mark_finished(self, prompt_id: str, status: TaskStatus, error: Optional[str] = None) -> TaskRecord:
        record = self.get(prompt_id)
        if not record:
            record = TaskRecord(
                prompt_id=prompt_id,
                project_id=None,
                client_id="unknown",
                status=status,
                created_at=datetime.utcnow().isoformat(),
            )
        record.status = status
        record.finished_at = datetime.utcnow().isoformat()
        record.error = error
        self.save(record)
        return record


task_state_store = TaskStateStore()


