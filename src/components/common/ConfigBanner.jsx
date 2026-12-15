import React, { useState } from 'react';
import { AlertTriangle, Key, ChevronDown, ChevronUp } from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabase';

export function ConfigBanner() {
  const [expanded, setExpanded] = useState(false);

  if (isSupabaseConfigured) {
    return null;
  }

  return (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 text-sm px-4 py-3 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <span className="font-semibold">
            Supabase belum terhubung:
          </span>
          <span className="text-amber-800">
            Isi file <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono text-xs">.env</code> dengan URL &amp; Anon Key Supabase Anda.
          </span>
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-xs font-semibold text-amber-800 hover:text-amber-950 flex items-center gap-1 underline underline-offset-2 ml-7 md:ml-0"
        >
          <Key className="w-3.5 h-3.5" />
          {expanded ? 'Sembunyikan Petunjuk' : 'Lihat Petunjuk Cepat'}
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="max-w-7xl mx-auto mt-3 p-4 bg-white/80 rounded-xl border border-amber-300 text-slate-700 text-xs space-y-2">
          <p className="font-semibold text-slate-900">Langkah menghubungkan Supabase:</p>
          <ol className="list-decimal pl-5 space-y-1">
            <li>Buka dashboard project Anda di <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-brand-600 underline">supabase.com</a>.</li>
            <li>Jalankan skrip SQL di file <code className="bg-slate-100 px-1 py-0.5 rounded">supabase/full_setup.sql</code> pada menu <strong>SQL Editor</strong>.</li>
            <li>Buka <strong>Project Settings</strong> &rarr; <strong>API</strong>, lalu salin <strong>Project URL</strong> dan <strong>anon/public key</strong>.</li>
            <li>Tempelkan ke file <code className="bg-slate-100 px-1 py-0.5 rounded">.env</code> di root folder proyek ini, lalu simpan file.</li>
          </ol>
        </div>
      )}
    </div>
  );
}

