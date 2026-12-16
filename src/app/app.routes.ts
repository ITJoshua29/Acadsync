import { Routes } from '@angular/router';
import { adminGuard, studentGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/admin/layout/admin-layout.component').then(m => m.AdminLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', loadComponent: () => import('./features/admin/dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent) },
      { path: 'directory', loadComponent: () => import('./features/admin/directory/admin-directory.component').then(m => m.AdminDirectoryComponent) },
      { path: 'students/:uid', loadComponent: () => import('./features/admin/students/admin-student-profile.component').then(m => m.AdminStudentProfileComponent) },
      { path: 'courses', loadComponent: () => import('./features/admin/courses/admin-courses.component').then(m => m.AdminCoursesComponent) },
      { path: 'subjects', loadComponent: () => import('./features/admin/subjects/admin-subjects.component').then(m => m.AdminSubjectsComponent) },
      { path: 'settings', loadComponent: () => import('./features/admin/settings/admin-settings.component').then(m => m.AdminSettingsComponent) },
    ],
  },
  {
    path: 'student',
    canActivate: [studentGuard],
    loadComponent: () => import('./features/student/layout/student-layout.component').then(m => m.StudentLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', loadComponent: () => import('./features/student/dashboard/student-dashboard.component').then(m => m.StudentDashboardComponent) },
      { path: 'notes/:id', loadComponent: () => import('./features/student/note/student-note.component').then(m => m.StudentNoteComponent) },
      { path: 'notes', loadComponent: () => import('./features/student/notes/student-notes.component').then(m => m.StudentNotesComponent) },
      { path: 'subjects', loadComponent: () => import('./features/student/subjects/student-subjects.component').then(m => m.StudentSubjectsComponent) },
      { path: 'tasks', loadComponent: () => import('./features/student/tasks/student-tasks.component').then(m => m.StudentTasksComponent) },
      { path: 'profile', loadComponent: () => import('./features/student/profile/student-profile.component').then(m => m.StudentProfileComponent) },
      { path: 'settings', redirectTo: 'profile', pathMatch: 'full' },
    ],
  },
  { path: '**', redirectTo: '' },
];
