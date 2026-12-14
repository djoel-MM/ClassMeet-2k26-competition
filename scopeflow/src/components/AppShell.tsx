'use client';

import React, { useState } from 'react';
import Sidebar from './Sidebar';
import WorkspaceHeader from './WorkspaceHeader';
import WorkflowStepper from './WorkflowStepper';

export default function AppShell({
  step,
  wide = false,
  pad = 'xl',
  children,
}: {
  step: 0 | 1 | 2;
  wide?: boolean;
  pad?: 'section' | 'xl';
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <WorkspaceHeader onOpenSidebar={() => setSidebarOpen(true)} />
        <WorkflowStepper step={step} wide={wide} />
        <main
          className={`flex-1 px-gutter-lg lg:px-gutter-xl ${
            pad === 'section' ? 'py-section' : 'py-gutter-xl'
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
