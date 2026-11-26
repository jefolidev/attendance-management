import { useRef, useState } from 'react'
import { AlertCircle, Download, FileSpreadsheet, LoaderCircle, Upload } from 'lucide-react'
import type { AxiosError } from 'axios'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getErrorMessage } from '@/lib/formatters'
import { toast } from 'sonner'
import {
	downloadAdminDataBackup,
	downloadAdminDataTemplate,
	importAdminDataWorkbook,
	type AdminDataImportError,
	type AdminDataImportIssue,
	type AdminDataImportResponse,
} from '@/services/admin-data-transfer-service'

type TransferAction = 'export' | 'template' | 'import' | null

const importLabels: Record<string, string> = {
	employees: 'funcionários',
	timeEntries: 'registros de ponto',
	timeBalances: 'saldos',
	timeBalanceEntries: 'eventos de saldo',
	workSchedules: 'escalas',
	workDays: 'dias de trabalho',
	workDaysWorkSchedules: 'vínculos de dias e escalas',
	workScheduleDayOverrides: 'exceções de escala',
	timeEntryJustifications: 'justificativas',
	employeePushSubscriptions: 'assinaturas de notificação',
	timeClockNotificationDeliveries: 'entregas de notificação',
}

function summarizeImport(result: AdminDataImportResponse) {
	const summary = Object.entries(result.imported)
		.filter(([, count]) => count > 0)
		.map(([key, count]) => `${count} ${importLabels[key] ?? key}`)
	return summary.length ? summary.join(', ') : 'Nenhum registro novo ou alterado.'
}

export function AdminDataTransferCards() {
	const fileInput = useRef<HTMLInputElement>(null)
	const [selectedFile, setSelectedFile] = useState<File | null>(null)
	const [action, setAction] = useState<TransferAction>(null)
	const [importError, setImportError] = useState('')
	const [importIssues, setImportIssues] = useState<AdminDataImportIssue[]>([])
	const [totalIssues, setTotalIssues] = useState(0)
	const [importSummary, setImportSummary] = useState('')

	async function handleExport() {
		setAction('export')
		try {
			await downloadAdminDataBackup()
			toast.success('Backup exportado.')
		} catch (error) {
			toast.error(getErrorMessage(error))
		} finally {
			setAction(null)
		}
	}

	async function handleTemplateDownload() {
		setAction('template')
		try {
			await downloadAdminDataTemplate()
			toast.success('Modelo Excel baixado.')
		} catch (error) {
			toast.error(getErrorMessage(error))
		} finally {
			setAction(null)
		}
	}

	async function handleImport() {
		if (!selectedFile) return
		setAction('import')
		setImportError('')
		setImportIssues([])
		setTotalIssues(0)
		setImportSummary('')
		try {
			const result = await importAdminDataWorkbook(selectedFile)
			const summary = summarizeImport(result)
			setImportSummary(summary)
			setSelectedFile(null)
			if (fileInput.current) fileInput.current.value = ''
			toast.success('Importação concluída.', { description: summary })
		} catch (error) {
			const response = (error as AxiosError<AdminDataImportError>).response?.data
			setImportError(response?.error ?? getErrorMessage(error))
			setImportIssues(response?.issues ?? [])
			setTotalIssues(response?.totalIssues ?? response?.issues?.length ?? 0)
		} finally {
			setAction(null)
		}
	}

	function handleFileSelection(file: File | undefined) {
		setImportError('')
		setImportIssues([])
		setTotalIssues(0)
		setImportSummary('')
		if (!file) {
			setSelectedFile(null)
			return
		}
		if (!file.name.toLowerCase().endsWith('.xlsx')) {
			setSelectedFile(null)
			toast.error('Selecione uma planilha .xlsx.')
			return
		}
		if (file.size > 100 * 1024 * 1024) {
			setSelectedFile(null)
			toast.error('O arquivo precisa ter até 100 MB.')
			return
		}
		setSelectedFile(file)
	}

	const isBusy = action !== null

	return (
		<section aria-labelledby="admin-data-transfer-title" className="space-y-4">
			<div>
				<h2 id="admin-data-transfer-title" className="text-lg font-medium">Backup e restauração</h2>
				<p className="mt-1 text-sm text-muted-foreground">Exporte ou restaure os dados do sistema em uma única pasta de trabalho Excel.</p>
			</div>

			<div className="grid gap-4 lg:grid-cols-2">
				<Card className="border-border/70 shadow-none">
					<CardHeader>
						<CardTitle className="flex items-center gap-2 text-lg font-medium"><Download aria-hidden="true" className="size-4 text-muted-foreground" />Exportar dados</CardTitle>
						<CardDescription>Baixe funcionários, pontos, banco de horas, escalas e demais vínculos em um único arquivo.</CardDescription>
					</CardHeader>
					<CardContent className="space-y-4">
						<Button onClick={() => void handleExport()} disabled={isBusy}>
							{action === 'export' ? <LoaderCircle className="animate-spin" /> : <Download />}
							{action === 'export' ? 'Preparando backup…' : 'Exportar tudo'}
						</Button>
						{action === 'export' && <p role="status" aria-live="polite" className="text-sm text-muted-foreground">Processando usuários, registros de ponto, saldos e escalas…</p>}
					</CardContent>
				</Card>

				<Card className="border-border/70 shadow-none">
					<CardHeader>
						<CardTitle className="flex items-center gap-2 text-lg font-medium"><Upload aria-hidden="true" className="size-4 text-muted-foreground" />Importar dados</CardTitle>
						<CardDescription>Use o modelo do sistema ou selecione um backup Excel para validar e restaurar.</CardDescription>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="flex flex-wrap gap-2">
							<Button variant="outline" onClick={() => void handleTemplateDownload()} disabled={isBusy}>
								{action === 'template' ? <LoaderCircle className="animate-spin" /> : <FileSpreadsheet />}
								{action === 'template' ? 'Preparando modelo…' : 'Baixar modelo'}
							</Button>
							<input ref={fileInput} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" aria-label="Selecionar arquivo Excel para importar" onChange={(event) => { handleFileSelection(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} />
							<Button variant="outline" onClick={() => fileInput.current?.click()} disabled={isBusy}>
								<FileSpreadsheet />Selecionar arquivo
							</Button>
						</div>

						{selectedFile && <p className="break-all text-sm text-muted-foreground">Arquivo selecionado: {selectedFile.name}</p>}

						<Button onClick={() => void handleImport()} disabled={isBusy || !selectedFile}>
							{action === 'import' ? <LoaderCircle className="animate-spin" /> : <Upload />}
							{action === 'import' ? 'Importando dados…' : 'Importar planilha'}
						</Button>

						{action === 'import' && <p role="status" aria-live="polite" className="text-sm text-muted-foreground">Validando vínculos e processando usuários, pontos, saldos, horários e justificativas…</p>}
						{importSummary && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">Importação concluída: {importSummary}</p>}
						{importError && <div role="alert" className="space-y-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
							<p className="flex items-start gap-2 font-medium text-destructive"><AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{importError}</p>
							{importIssues.length > 0 && <ul className="space-y-1 pl-6 text-muted-foreground">
								{importIssues.slice(0, 6).map((issue, index) => <li key={`${issue.sheet}-${issue.row}-${index}`}>{issue.sheet}, linha {issue.row}{issue.field ? ` (${issue.field})` : ''}: {issue.message}</li>)}
							</ul>}
							{totalIssues > importIssues.length && <p className="pl-6 text-muted-foreground">Mostrando {importIssues.length} de {totalIssues} erros.</p>}
						</div>}
					</CardContent>
				</Card>
			</div>
		</section>
	)
}
