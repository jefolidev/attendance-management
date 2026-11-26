import { api } from '@/lib/api'

const workbookMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

async function downloadWorkbook(url: string, filename: string) {
	const { data } = await api.get<Blob>(url, { responseType: 'blob' })
	const blob = new Blob([data], { type: workbookMime })
	const objectUrl = URL.createObjectURL(blob)
	const link = document.createElement('a')
	link.href = objectUrl
	link.download = filename
	document.body.append(link)
	link.click()
	link.remove()
	window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0)
}

export function downloadAdminDataBackup() {
	return downloadWorkbook('/admin/data/export', 'ponto-digital-backup.xlsx')
}

export function downloadAdminDataTemplate() {
	return downloadWorkbook('/admin/data/template', 'ponto-digital-template.xlsx')
}

export interface AdminDataImportIssue {
	sheet: string
	row: number
	field?: string
	message: string
}

export interface AdminDataImportResponse {
	message: string
	imported: Record<string, number>
}

export interface AdminDataImportError {
	error: string
	totalIssues?: number
	issues?: AdminDataImportIssue[]
}

export async function importAdminDataWorkbook(file: File) {
	const formData = new FormData()
	formData.append('file', file)
	const { data } = await api.post<AdminDataImportResponse>('/admin/data/import', formData, {
		headers: { 'Content-Type': 'multipart/form-data' },
	})
	return data
}
