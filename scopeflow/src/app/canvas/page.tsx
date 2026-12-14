'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

import AppShell from '@/components/AppShell';

export default function CanvasPage() {
  return (
    <AppShell step={1} wide>
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-4">Scope Canvas</h1>
        <p className="mb-4">Canvas page - under construction</p>
        <p className="text-sm text-muted-foreground">Fitur lengkap akan segera hadir.</p>
        <div className="mt-4">
          <Link href="/capture" className="btn btn-primary me-2">
            <span className="icon"></span>
            Dari Capture
          </Link>
          <Link href="/compile" className="btn btn-outline">
            <span className="icon"></span>
            Ke Compile
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
