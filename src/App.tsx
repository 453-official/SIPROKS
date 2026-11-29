import { lazy, Suspense, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell, ModulePlaceholder } from './components/layout/AppShell'
import { Spinner } from './components/ui'
import { useAuth } from './contexts/AuthContext'
import { useSettings } from './contexts/SettingsContext'

// Halaman dimuat sesuai rute agar bundle awal tetap ringan.
const Login = lazy(() => import('./pages/Login'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const SchoolProfile = lazy(() => import('./pages/SchoolProfile'))
const AcademicYears = lazy(() => import('./pages/AcademicYears'))
const Programs = lazy(() => import('./pages/Programs'))
const ProgramDetail = lazy(() => import('./pages/ProgramDetail'))
const Activities = lazy(() => import('./pages/Activities'))
const ActivityDetail = lazy(() => import('./pages/ActivityDetail'))
const Committees = lazy(() => import('./pages/Committees'))
const Documents = lazy(() => import('./pages/Documents'))
const Templates = lazy(() => import('./pages/Templates'))
const TemplateEditor = lazy(() => import('./pages/TemplateEditor'))
const Regulations = lazy(() => import('./pages/Regulations'))
const Budgets = lazy(() => import('./pages/Budgets'))
const Archive = lazy(() => import('./pages/Archive'))
const Calendar = lazy(() => import('./pages/Calendar'))
const Monitoring = lazy(() => import('./pages/Monitoring'))
const Evaluation = lazy(() => import('./pages/Evaluation'))
const Reports = lazy(() => import('./pages/Reports'))
const Settings = lazy(() => import('./pages/Settings'))

function Protected({ children }: { children: ReactNode }) {
  const { session, preview, loading } = useAuth()
  if (loading) return <div className="flex min-h-screen items-center justify-center"><Spinner /></div>
  if (!session && !preview) return <Navigate to="/login" replace />
  return <>{children}</>
}

function Placeholder({ titleKey, phase }: { titleKey: string; phase: string }) {
  const { lang } = useSettings()
  return (
    <ModulePlaceholder titleKey={titleKey} phase={phase}>
      <p className="max-w-2xl text-sm leading-relaxed text-slate-500">
        {lang === 'id'
          ? 'Fondasi, skema 52 tabel, alur program → kegiatan → panitia → dokumen, dan ekspor DOCX/XLSX sudah tersedia. Modul lanjutan akan dibangun pada fase roadmap berikutnya tanpa mengubah data tahun sebelumnya.'
          : 'The foundation, 52-table schema, program → activity → committee → document flow, and DOCX/XLSX exports are ready. Advanced modules follow later roadmap phases without altering previous-year data.'}
      </p>
    </ModulePlaceholder>
  )
}

export default function App() {
  return (
    <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center"><Spinner /></div>}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Protected><AppShell /></Protected>}>
          <Route index element={<Dashboard />} />
          <Route path="profil-sekolah" element={<SchoolProfile />} />
          <Route path="tahun-pelajaran" element={<AcademicYears />} />
          <Route path="program-kerja" element={<Programs />} />
          <Route path="program-kerja/:id" element={<ProgramDetail />} />
          <Route path="kegiatan" element={<Activities />} />
          <Route path="kegiatan/:id" element={<ActivityDetail />} />
          <Route path="kepanitiaan" element={<Committees />} />
          <Route path="dokumen" element={<Documents />} />
          <Route path="template" element={<Templates />} />
          <Route path="template/:id/edit" element={<TemplateEditor />} />
          <Route path="regulasi" element={<Regulations />} />
          <Route path="anggaran" element={<Budgets />} />
          <Route path="arsip" element={<Archive />} />
          <Route path="pengaturan" element={<Settings />} />

          <Route path="kalender" element={<Calendar />} />
          <Route path="akademik" element={<Placeholder titleKey="nav.academic" phase="3" />} />
          <Route path="kokurikuler" element={<Placeholder titleKey="nav.cocurricular" phase="3" />} />
          <Route path="ekstrakurikuler" element={<Placeholder titleKey="nav.extracurricular" phase="3" />} />
          <Route path="kesiswaan" element={<Placeholder titleKey="nav.student" phase="3" />} />
          <Route path="monitoring" element={<Monitoring />} />
          <Route path="evaluasi" element={<Evaluation />} />
          <Route path="laporan" element={<Reports />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
