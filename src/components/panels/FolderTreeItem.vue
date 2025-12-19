<template>
  <div class="folder-tree-item">
    <div
      class="folder-item"
      :class="{ active: currentFolderId === folder.id, expanded: expanded }"
      @click="toggleExpand"
      @dblclick="selectFolder"
    >
      <span class="expand-icon" v-if="folder.children.length > 0" @click.stop="toggleExpand">
        {{ expanded ? '▼' : '▶' }}
      </span>
      <span v-else class="expand-placeholder"></span>
      <span class="folder-icon">📁</span>
      <span class="folder-name" @click.stop="selectFolder">{{ folder.name }}</span>
      <span class="file-count" v-if="folder.file_count > 0">({{ folder.file_count }})</span>
      <div class="folder-actions" @click.stop>
        <button class="rename-btn" @click="renameFolder" title="重命名文件夹">编辑</button>
        <button class="new-subfolder-btn" @click="createSubfolder" title="新建子文件夹">新建</button>
        <button class="delete-btn" @click="deleteFolder" title="删除文件夹">删除</button>
      </div>
    </div>
    <div v-if="expanded && folder.children.length > 0" class="children">
      <FolderTreeItem
        v-for="child in folder.children"
        :key="child.id"
        :folder="child"
        :current-folder-id="currentFolderId"
        @select="$emit('select', $event)"
        @create-subfolder="$emit('create-subfolder', $event)"
        @rename="$emit('rename', $event)"
        @delete="$emit('delete', $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

interface Folder {
  id: string
  name: string
  parent_id: string | null
  project_id: string
  created_at: string
  file_count: number
  children: Folder[]
}

interface Props {
  folder: Folder
  currentFolderId: string | null
}

const props = defineProps<Props>()

const emit = defineEmits<{
  select: [folderId: string]
  'create-subfolder': [parentId: string]
  rename: [folderId: string]
  delete: [folderId: string]
}>()

const expanded = ref(false)

function toggleExpand() {
  if (props.folder.children.length > 0) {
    expanded.value = !expanded.value
  }
}

function selectFolder() {
  emit('select', props.folder.id)
}

function createSubfolder() {
  emit('create-subfolder', props.folder.id)
}

function renameFolder() {
  emit('rename', props.folder.id)
}

function deleteFolder() {
  if (confirm(`确定删除文件夹 "${props.folder.name}"？将同时删除文件夹内的所有文件和子文件夹！`)) {
    emit('delete', props.folder.id)
  }
}
</script>

<style scoped lang="scss">
.folder-tree-item {
  .folder-item {
    padding: 4px 8px;
    padding-left: 20px;
    border-radius: 4px;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 6px;
    transition: background 0.2s;
    position: relative;
    font-size: 12px;

    &:hover {
      background: #333;

      .folder-actions {
        opacity: 1;
      }
    }

    &.active {
      background: #3949ab;
      color: #fff;
    }

    .expand-icon {
      width: 12px;
      font-size: 10px;
      color: #888;
      flex-shrink: 0;
    }

    .expand-placeholder {
      width: 12px;
      flex-shrink: 0;
    }

    .folder-icon {
      font-size: 14px;
      flex-shrink: 0;
    }

    .folder-name {
      flex: 1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .file-count {
      font-size: 11px;
      color: #888;
      flex-shrink: 0;
    }

    .folder-actions {
      display: flex;
      gap: 4px;
      opacity: 0;
      transition: opacity 0.2s;
      flex-shrink: 0;

      button {
        padding: 2px 6px;
        background: #444;
        border: none;
        border-radius: 3px;
        color: #eee;
        cursor: pointer;
        font-size: 11px;
        line-height: 1;
        transition: background 0.2s;

        &:hover {
          background: #555;
        }

        &.rename-btn:hover {
          background: #3498db;
        }

        &.delete-btn:hover {
          background: #e74c3c;
        }
      }
    }
  }

  .children {
    margin-left: 12px;
    border-left: 1px solid #333;
    padding-left: 8px;
  }
}
</style>

