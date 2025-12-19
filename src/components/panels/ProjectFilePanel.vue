<template>
  <div class="project-file-panel" v-if="projectId">
    <div class="header">
      <div class="title">项目文件区</div>
      <div class="actions">
        <button class="new-folder-btn" @click="showCreateFolderDialog" title="新建文件夹">
          <span class="icon-text">新建</span>
        </button>
        <button class="location-btn" @click="openLocationDialog" title="查看保存位置" v-if="projectId">
          <span class="icon-text">位置</span>
        </button>
        <label class="upload-btn">
          上传
          <input type="file" multiple @change="onFileChange" />
        </label>
        <button class="refresh-btn" @click="refresh" :disabled="loading">
          {{ loading ? '刷新中...' : '刷新' }}
        </button>
      </div>
    </div>

    <!-- 文件夹树 -->
    <div class="folder-tree">
      <div class="folder-item root" :class="{ active: currentFolderId === null }" @click="selectFolder(null)">
        <span class="folder-icon">📁</span>
        <span class="folder-name">{{ rootFolderName }}</span>
        <span class="file-count" v-if="rootFileCount > 0">({{ rootFileCount }})</span>
        <div class="folder-actions" @click.stop>
          <button class="rename-btn" @click="showRenameRootDialog" title="重命名根目录">编辑</button>
        </div>
      </div>
      <FolderTreeItem
        v-for="folder in folders"
        :key="folder.id"
        :folder="folder"
        :current-folder-id="currentFolderId"
        @select="selectFolder"
        @create-subfolder="handleCreateSubfolder"
        @rename="handleRenameFolder"
        @delete="handleDeleteFolder"
      />
    </div>

    <!-- 文件列表 -->
    <div class="file-list">
      <div class="file-list-header">
        <span>当前文件夹: {{ currentFolderName }}</span>
        <button v-if="currentFolderId" class="back-btn" @click="selectFolder(null)">返回根目录</button>
      </div>
      <div class="files" v-if="files.length">
        <div
          v-for="file in files"
          :key="file.id"
          class="file-item"
          @contextmenu.prevent="showFileMenu($event, file)"
        >
          <div class="file-icon">📄</div>
          <div class="file-info">
            <div class="file-name" :title="file.original_filename || file.name">
              {{ file.original_filename || file.name }}
            </div>
            <div class="file-meta">
              <span>{{ formatSize(file.size) }}</span>
              <span>·</span>
              <span>{{ formatTime(file.uploaded_at) }}</span>
            </div>
          </div>
          <div class="file-actions">
            <button @click="attachToCurrentNode(file)" :disabled="!selectedNode" title="插入到节点">
              附加
            </button>
            <button @click="downloadFile(file)" title="下载">下载</button>
            <button class="danger" @click="removeFile(file)" title="删除">删除</button>
          </div>
        </div>
      </div>
      <div class="empty" v-else>
        <p>当前文件夹暂无文件</p>
        <p class="hint">可以点击上方"上传"按钮上传文件</p>
      </div>
    </div>

    <!-- 创建文件夹对话框 -->
    <div v-if="showFolderDialog" class="modal-mask" @click="showFolderDialog = false">
      <div class="modal" @click.stop>
        <div class="modal-header">
          <span>新建文件夹</span>
          <button class="close" @click="showFolderDialog = false">×</button>
        </div>
        <div class="modal-body">
          <input
            v-model="newFolderName"
            type="text"
            placeholder="请输入文件夹名称"
            @keyup.enter="createFolder"
            ref="folderNameInput"
          />
        </div>
        <div class="modal-footer">
          <button @click="showFolderDialog = false">取消</button>
          <button class="primary" @click="createFolder">创建</button>
        </div>
      </div>
    </div>

    <!-- 重命名对话框 -->
    <div v-if="showRenameDialog" class="modal-mask" @click="showRenameDialog = false">
      <div class="modal" @click.stop>
        <div class="modal-header">
          <span>{{ renameTarget === null ? '重命名根目录' : '重命名文件夹' }}</span>
          <button class="close" @click="showRenameDialog = false">×</button>
        </div>
        <div class="modal-body">
          <input
            v-model="renameFolderName"
            type="text"
            :placeholder="renameTarget === null ? '请输入根目录名称' : '请输入文件夹名称'"
            @keyup.enter="confirmRename"
            ref="renameInput"
          />
        </div>
        <div class="modal-footer">
          <button @click="showRenameDialog = false">取消</button>
          <button class="primary" @click="confirmRename">确定</button>
        </div>
      </div>
    </div>

    <!-- 保存位置对话框 -->
    <div v-if="showLocationDialog" class="modal-mask" @click="showLocationDialog = false">
      <div class="modal location-modal" @click.stop>
        <div class="modal-header">
          <span>文件夹保存位置</span>
          <button class="close" @click="showLocationDialog = false">×</button>
        </div>
        <div class="modal-body">
          <div class="location-info">
            <div class="location-item">
              <label>项目根目录：</label>
              <div class="location-path" :title="projectRootPath">
                {{ projectRootPath }}
              </div>
              <button class="copy-btn" @click="copyToClipboard(projectRootPath)" title="复制路径">
                复制
              </button>
            </div>
            <div class="location-item" v-if="currentFolderId">
              <label>当前文件夹：</label>
              <div class="location-path" :title="currentFolderPath">
                {{ currentFolderPath }}
              </div>
              <button class="copy-btn" @click="copyToClipboard(currentFolderPath)" title="复制路径">
                复制
              </button>
            </div>
            <div class="location-item" v-else>
              <label>当前文件夹：</label>
              <div class="location-path" :title="projectDataPath">
                {{ projectDataPath }}
              </div>
              <button class="copy-btn" @click="copyToClipboard(projectDataPath)" title="复制路径">
                复制
              </button>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="primary" @click="showLocationDialog = false">确定</button>
        </div>
      </div>
    </div>
  </div>
  <div v-else class="project-file-panel empty-project">
    <div class="empty-content">
      <p>未选择项目</p>
      <p class="hint">项目文件区需要先创建或选择项目</p>
      <button class="create-project-btn" @click="handleCreateProject">
        创建新项目
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, watch, ref, nextTick } from 'vue'
import { useProjectFileStore } from '@/store/useProjectFileStore'
import { useGraphStore } from '@/store/useGraphStore'
import apiClient from '@/api/axios-config'
import FolderTreeItem from './FolderTreeItem.vue'

interface Props {
  projectId?: string
}

const props = withDefaults(defineProps<Props>(), {
  projectId: undefined
})

interface Folder {
  id: string
  name: string
  parent_id: string | null
  project_id: string
  created_at: string
  file_count: number
  children: Folder[]
}

interface File {
  id: string
  name: string
  original_filename: string
  folder_id: string | null
  size: number
  mime_type: string | null
  uploaded_at: string
  tags: string[]
  note: string | null
}

const fileStore = useProjectFileStore()
const graphStore = useGraphStore()

const loading = ref(false)
const folders = ref<Folder[]>([])
const files = ref<File[]>([])
const currentFolderId = ref<string | null>(null)
const showFolderDialog = ref(false)
const newFolderName = ref('')
const folderNameInput = ref<HTMLInputElement | null>(null)
const showRenameDialog = ref(false)
const renameFolderName = ref('')
const renameTarget = ref<string | null>(null) // null表示根目录，否则是文件夹ID
const renameInput = ref<HTMLInputElement | null>(null)
const rootFolderName = ref('根目录')
const currentProject = ref<any>(null)
const showLocationDialog = ref(false)
const projectStoragePath = ref('')

const selectedNode = computed(() => graphStore.selectedNode)
const currentFolderName = computed(() => {
  if (!currentFolderId.value) return '根目录'
  const findFolder = (list: Folder[]): Folder | null => {
    for (const f of list) {
      if (f.id === currentFolderId.value) return f
      const found = findFolder(f.children)
      if (found) return found
    }
    return null
  }
  const folder = findFolder(folders.value)
  return folder ? folder.name : '未知文件夹'
})

const rootFileCount = computed(() => {
  return files.value.filter(f => !f.folder_id).length
})

const projectRootPath = computed(() => {
  if (!props.projectId || !projectStoragePath.value) return '未加载'
  return `${projectStoragePath.value}/projects/${props.projectId}`
})

const projectDataPath = computed(() => {
  if (!props.projectId || !projectStoragePath.value) return '未加载'
  return `${projectStoragePath.value}/projects/${props.projectId}/data`
})

const currentFolderPath = computed(() => {
  if (!props.projectId || !projectStoragePath.value || !currentFolderId.value) return projectDataPath.value
  return `${projectStoragePath.value}/projects/${props.projectId}/data/${currentFolderId.value}`
})

async function loadProject() {
  if (!props.projectId) return
  try {
    const res = await apiClient.get(`/api/projects/${props.projectId}`)
    currentProject.value = res.data
    rootFolderName.value = res.data.metadata?.name || '根目录'
    
    // 加载存储路径
    try {
      const storageRes = await apiClient.get('/api/projects/storage-path')
      projectStoragePath.value = storageRes.data.storage_path || './storage'
    } catch (e) {
      console.warn('[ProjectFilePanel] Failed to load storage path', e)
      projectStoragePath.value = './storage'
    }
  } catch (e: any) {
    console.error('[ProjectFilePanel] loadProject failed', e)
    rootFolderName.value = '根目录'
  }
}

onMounted(() => {
  if (props.projectId) {
    loadProject()
    loadFolders()
    loadFiles()
  }
})

watch(() => props.projectId, (newId) => {
  if (newId) {
    loadProject()
    loadFolders()
    loadFiles()
  } else {
    folders.value = []
    files.value = []
    currentFolderId.value = null
    rootFolderName.value = '根目录'
    currentProject.value = null
  }
})

watch(currentFolderId, () => {
  loadFiles()
})

async function loadFolders() {
  if (!props.projectId) return
  try {
    loading.value = true
    const res = await apiClient.get<Folder[]>(`/api/projects/${props.projectId}/files/folders`)
    folders.value = res.data || []
  } catch (e: any) {
    console.error('[ProjectFilePanel] loadFolders failed', e)
  } finally {
    loading.value = false
  }
}

async function loadFiles() {
  if (!props.projectId) return
  try {
    loading.value = true
    const params = currentFolderId.value ? { folder_id: currentFolderId.value } : {}
    const res = await apiClient.get<File[]>(`/api/projects/${props.projectId}/files`, { params })
    files.value = res.data || []
  } catch (e: any) {
    console.error('[ProjectFilePanel] loadFiles failed', e)
  } finally {
    loading.value = false
  }
}

function refresh() {
  loadFolders()
  loadFiles()
}

function selectFolder(folderId: string | null) {
  currentFolderId.value = folderId
}

function showCreateFolderDialog() {
  showFolderDialog.value = true
  newFolderName.value = ''
  nextTick(() => {
    folderNameInput.value?.focus()
  })
}

async function createFolder() {
  if (!newFolderName.value.trim() || !props.projectId) return
  
  try {
    await apiClient.post(`/api/projects/${props.projectId}/files/folders`, {
      name: newFolderName.value.trim(),
      parent_id: currentFolderId.value
    })
    showFolderDialog.value = false
    newFolderName.value = ''
    await loadFolders()
  } catch (e: any) {
    console.error('[ProjectFilePanel] createFolder failed', e)
    alert('创建文件夹失败：' + (e.response?.data?.detail || e.message || '未知错误'))
  }
}

function handleCreateSubfolder(parentId: string) {
  currentFolderId.value = parentId
  showCreateFolderDialog()
}

async function showRenameRootDialog() {
  renameTarget.value = null
  renameFolderName.value = rootFolderName.value
  showRenameDialog.value = true
  nextTick(() => {
    renameInput.value?.focus()
    renameInput.value?.select()
  })
}

function handleRenameFolder(folderId: string) {
  const findFolder = (list: Folder[]): Folder | null => {
    for (const f of list) {
      if (f.id === folderId) return f
      const found = findFolder(f.children)
      if (found) return found
    }
    return null
  }
  const folder = findFolder(folders.value)
  if (!folder) return
  
  renameTarget.value = folderId
  renameFolderName.value = folder.name
  showRenameDialog.value = true
  nextTick(() => {
    renameInput.value?.focus()
    renameInput.value?.select()
  })
}

async function confirmRename() {
  if (!renameFolderName.value.trim() || !props.projectId) return
  
  try {
    if (renameTarget.value === null) {
      // 重命名根目录（项目名称）
      await apiClient.put(`/api/projects/${props.projectId}`, {
        name: renameFolderName.value.trim(),
        description: currentProject.value?.metadata?.description || ''
      })
      rootFolderName.value = renameFolderName.value.trim()
      await loadProject() // 重新加载项目信息
    } else {
      // 重命名文件夹 - 需要找到文件夹以获取parent_id
      const findFolder = (list: Folder[]): Folder | null => {
        for (const f of list) {
          if (f.id === renameTarget.value) return f
          const found = findFolder(f.children)
          if (found) return found
        }
        return null
      }
      const folder = findFolder(folders.value)
      if (!folder) {
        alert('找不到要重命名的文件夹')
        return
      }
      
      await apiClient.put(`/api/projects/${props.projectId}/files/folders/${renameTarget.value}`, {
        name: renameFolderName.value.trim(),
        parent_id: folder.parent_id // 保持原有父文件夹
      })
      await loadFolders()
    }
    showRenameDialog.value = false
    renameFolderName.value = ''
    renameTarget.value = null
  } catch (e: any) {
    console.error('[ProjectFilePanel] rename failed', e)
    alert('重命名失败：' + (e.response?.data?.detail || e.message || '未知错误'))
  }
}

async function handleDeleteFolder(folderId: string) {
  if (!confirm('确定删除此文件夹？将同时删除文件夹内的所有文件和子文件夹！')) return
  if (!props.projectId) return
  
  try {
    await apiClient.delete(`/api/projects/${props.projectId}/files/folders/${folderId}`)
    await loadFolders()
    if (currentFolderId.value === folderId) {
      currentFolderId.value = null
    }
  } catch (e: any) {
    console.error('[ProjectFilePanel] deleteFolder failed', e)
    alert('删除文件夹失败：' + (e.response?.data?.detail || e.message || '未知错误'))
  }
}

async function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  if (!input.files || !input.files.length || !props.projectId) return

  for (const file of Array.from(input.files)) {
    try {
      const formData = new FormData()
      formData.append('file', file)
      if (currentFolderId.value) {
        formData.append('folder_id', currentFolderId.value)
      }
      
      await apiClient.post(`/api/projects/${props.projectId}/files/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
    } catch (e: any) {
      console.error('[ProjectFilePanel] upload failed', e)
      alert(`上传文件 ${file.name} 失败：` + (e.response?.data?.detail || e.message || '未知错误'))
    }
  }
  
  input.value = ''
  await loadFiles()
  await loadFolders()
}

function formatSize(size: number) {
  if (!size && size !== 0) return ''
  if (size < 1024) return size + ' B'
  if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB'
  if (size < 1024 * 1024 * 1024) return (size / 1024 / 1024).toFixed(1) + ' MB'
  return (size / 1024 / 1024 / 1024).toFixed(1) + ' GB'
}

function formatTime(iso: string) {
  if (!iso) return ''
  const d = new Date(iso)
  const m = (d.getMonth() + 1).toString().padStart(2, '0')
  const day = d.getDate().toString().padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

async function downloadFile(file: File) {
  if (!props.projectId) return
  try {
    const res = await apiClient.get(
      `/api/projects/${props.projectId}/files/${file.id}/download`,
      { responseType: 'blob' }
    )
    const url = URL.createObjectURL(res.data as any)
    const a = document.createElement('a')
    a.href = url
    a.download = file.original_filename || file.name
    a.click()
    URL.revokeObjectURL(url)
  } catch (e) {
    console.error(e)
    alert('下载失败')
  }
}

async function removeFile(file: File) {
  if (!confirm(`确定删除文件：${file.original_filename || file.name}？`)) return
  if (!props.projectId) return
  
  try {
    await apiClient.delete(`/api/projects/${props.projectId}/files/${file.id}`)
    await loadFiles()
    await loadFolders()
  } catch (e: any) {
    console.error('[ProjectFilePanel] deleteFile failed', e)
    alert('删除失败：' + (e.response?.data?.detail || e.message || '未知错误'))
  }
}

function attachToCurrentNode(file: File) {
  const node = selectedNode.value as any
  if (!node) {
    alert('请先在画布中选择一个节点')
    return
  }

  const data = (node.data ||= {})

  if ('storage_path' in data) {
    data.storage_path = file.storage_path || file.name
  } else if ('file_path' in data) {
    data.file_path = file.storage_path || file.name
  } else {
    data.file_id = file.id
  }

  if (node.type === 'ComplianceCheck' && !data.source_file_ids) {
    data.source_file_ids = [file.id]
  }

  ;(window as any).engine?.forceRender?.()
  alert(`已将文件引用插入节点：${node.type}`)
}

function showFileMenu(event: MouseEvent, file: File) {
  // 右键菜单可以后续扩展
}

function openLocationDialog() {
  showLocationDialog.value = true
}

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    alert('路径已复制到剪贴板')
  } catch (e) {
    // 降级方案
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    try {
      document.execCommand('copy')
      alert('路径已复制到剪贴板')
    } catch (err) {
      alert('复制失败，请手动复制')
    }
    document.body.removeChild(textarea)
  }
}

async function handleCreateProject() {
  const name = prompt('请输入项目名称：', '新项目')
  if (!name) return
  
  try {
    const res = await apiClient.post('/api/projects', {
      name,
      description: ''
    })
    const projectId = res.data.id || res.data.project_id
    if (projectId) {
      graphStore.setProjectContext(projectId)
      await loadProject()
      await loadFolders()
      await loadFiles()
    }
  } catch (e: any) {
    console.error('[ProjectFilePanel] Create project failed', e)
    alert('创建项目失败：' + (e.response?.data?.detail || e.message || '未知错误'))
  }
}
</script>

<style scoped lang="scss">
.project-file-panel {
  width: 300px;
  height: 100%;
  background: #252525;
  border-left: 1px solid #333;
  display: flex;
  flex-direction: column;
  color: #eee;
  font-size: 12px;

  &.empty-project {
    align-items: center;
    justify-content: center;
    padding: 20px;

    .empty-content {
      text-align: center;
      
      p {
        margin: 8px 0;
        color: #888;
        font-size: 13px;
      }

      .hint {
        font-size: 11px;
        color: #666;
        margin-bottom: 16px;
      }

      .create-project-btn {
        padding: 8px 16px;
        background: #3498db;
        border: none;
        border-radius: 4px;
        color: #fff;
        cursor: pointer;
        font-size: 12px;
        transition: background 0.2s;

        &:hover {
          background: #2980b9;
        }
      }
    }
  }

  .header {
    padding: 10px 12px;
    border-bottom: 1px solid #333;
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #2a2a2a;
    flex-shrink: 0;

    .title {
      font-weight: 600;
      font-size: 13px;
    }

    .actions {
      display: flex;
      gap: 6px;
      align-items: center;

      .new-folder-btn,
      .location-btn {
        padding: 4px 10px;
        background: #444;
        border: none;
        border-radius: 3px;
        color: #eee;
        cursor: pointer;
        font-size: 11px;
        transition: background 0.2s;
        white-space: nowrap;
        
        .icon-text {
          display: inline-block;
        }
        
        &:hover {
          background: #555;
        }
      }

      .upload-btn {
        position: relative;
        display: inline-flex;
        align-items: center;
        padding: 4px 8px;
        background: #3498db;
        border-radius: 3px;
        cursor: pointer;
        font-size: 12px;
        input[type='file'] {
          position: absolute;
          inset: 0;
          opacity: 0;
          cursor: pointer;
        }
      }

      .refresh-btn {
        padding: 4px 8px;
        background: #444;
        border: none;
        border-radius: 3px;
        color: #eee;
        cursor: pointer;
        font-size: 14px;
        &:disabled {
          opacity: 0.5;
          cursor: default;
        }
      }
    }
  }

  .folder-tree {
    flex: 0 0 180px;
    overflow-y: auto;
    border-bottom: 1px solid #333;
    padding: 8px;
    background: #1f1f1f;

    .folder-item {
      padding: 6px 8px;
      border-radius: 4px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
      transition: background 0.2s;
      margin-bottom: 2px;
      position: relative;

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

      .folder-icon {
        font-size: 14px;
        flex-shrink: 0;
      }

      .folder-name {
        flex: 1;
        font-size: 12px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        min-width: 0;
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
        margin-left: auto;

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
  }

  .file-list {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;

    .file-list-header {
      padding: 8px 12px;
      border-bottom: 1px solid #333;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: #aaa;
      flex-shrink: 0;

      .back-btn {
        padding: 2px 6px;
        background: #444;
        border: none;
        border-radius: 3px;
        color: #eee;
        cursor: pointer;
        font-size: 11px;
      }
    }

    .files {
      flex: 1;
      overflow-y: auto;
      padding: 8px;
    }

    .file-item {
      border: 1px solid #333;
      border-radius: 4px;
      padding: 8px;
      margin-bottom: 6px;
      background: #2a2a2a;
      display: flex;
      align-items: center;
      gap: 8px;
      transition: background 0.2s;

      &:hover {
        background: #333;
      }

      .file-icon {
        font-size: 16px;
        flex-shrink: 0;
      }

      .file-info {
        flex: 1;
        min-width: 0;

        .file-name {
          font-size: 12px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          margin-bottom: 2px;
        }

        .file-meta {
          font-size: 10px;
          color: #888;
        }
      }

      .file-actions {
        display: flex;
        gap: 4px;
        flex-shrink: 0;

          button {
            padding: 4px 8px;
            background: #444;
            border: none;
            border-radius: 3px;
            color: #eee;
            cursor: pointer;
            font-size: 11px;
            transition: background 0.2s;
            white-space: nowrap;

            &:hover:not(:disabled) {
              background: #555;
            }

            &:disabled {
              opacity: 0.5;
              cursor: default;
            }

            &.danger:hover {
              background: #e74c3c;
            }
          }
      }
    }

    .empty {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px;
      text-align: center;
      color: #666;

      p {
        margin: 4px 0;
        font-size: 12px;
      }

      .hint {
        font-size: 11px;
        color: #555;
      }
    }
  }
}

// 模态框样式
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
  padding: 20px;
  overflow-y: auto;
}

.modal {
  width: 100%;
  max-width: 400px;
  max-height: calc(100vh - 40px);
  background: #1f1f1f;
  border: 1px solid #333;
  border-radius: 8px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.35);
  color: #eee;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  margin: auto;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #333;
  font-weight: 600;

  .close {
    background: none;
    border: none;
    color: #aaa;
    font-size: 24px;
    cursor: pointer;
    padding: 0;
    width: 24px;
    height: 24px;
    line-height: 24px;

    &:hover {
      color: #fff;
    }
  }
}

.modal-body {
  padding: 16px;
  overflow-y: auto;
  flex: 1;

  input {
    width: 100%;
    padding: 8px 12px;
    background: #2a2a2a;
    border: 1px solid #444;
    border-radius: 4px;
    color: #eee;
    font-size: 13px;
    box-sizing: border-box;

    &:focus {
      outline: none;
      border-color: #3498db;
    }
  }

  .location-info {
    display: flex;
    flex-direction: column;
    gap: 16px;

    .location-item {
      display: flex;
      flex-direction: column;
      gap: 8px;

      label {
        font-size: 12px;
        color: #aaa;
        font-weight: 600;
      }

      .location-path {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        padding: 10px 12px;
        background: #2a2a2a;
        border: 1px solid #444;
        border-radius: 4px;
        color: #eee;
        font-size: 12px;
        font-family: 'Courier New', monospace;
        word-break: break-all;
        flex: 1;
        min-height: 40px;
      }

      .copy-btn {
        padding: 6px 12px;
        background: #444;
        border: none;
        border-radius: 4px;
        color: #eee;
        cursor: pointer;
        font-size: 14px;
        transition: background 0.2s;
        align-self: flex-start;
        margin-top: 4px;

        &:hover {
          background: #555;
        }
      }
    }
  }
}

.location-modal {
  max-width: 600px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 16px;
  border-top: 1px solid #333;

  button {
    padding: 6px 16px;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 12px;
    transition: background 0.2s;

    &:not(.primary) {
      background: #444;
      color: #eee;

      &:hover {
        background: #555;
      }
    }

    &.primary {
      background: #3498db;
      color: #fff;

      &:hover {
        background: #2980b9;
      }
    }
  }
}
</style>

