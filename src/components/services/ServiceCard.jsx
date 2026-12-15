import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, CheckCircle } from 'lucide-react';
import { formatRupiah } from '../../utils/formatters';

export function ServiceCard({ service }) {
  return (
    <div className="group bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col justify-between hover:shadow-xl hover:border-brand-300 transition-all duration-300 transform hover:-translate-y-1">
      <div>
        {/* Header tag & estimated time */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-100">
            <CheckCircle className="w-3 h-3 text-brand-600" />
            Layanan Digital
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-slate-400 font-medium">
            <Clock className="w-3.5 h-3.5" />
            {service.estimated_time || '1-2 Hari'}
          </span>
        </div>

        {/* Title */}
        <h3 className="text-xl font-bold text-slate-900 group-hover:text-brand-600 transition-colors mb-2">
          {service.name}
        </h3>

        {/* Description */}
        <p className="text-sm text-slate-500 line-clamp-3 mb-6 leading-relaxed">
          {service.description}
        </p>
      </div>

      <div>
        {/* Price */}
        <div className="pt-4 border-t border-slate-100 mb-5 flex items-baseline justify-between">
          <span className="text-xs font-medium text-slate-400">Mulai dari</span>
          <span className="text-xl font-extrabold text-brand-700">
            {formatRupiah(service.price)}
          </span>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2">
          <Link
            to={`/services/${service.slug || service.id}`}
            className="inline-flex items-center justify-center px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition text-center"
          >
            Lihat Detail
          </Link>
          <Link
            to={`/order/new?service=${service.slug || service.id}`}
            className="inline-flex items-center justify-center gap-1 px-3 py-2.5 text-xs sm:text-sm font-semibold text-white bg-brand-600 rounded-xl hover:bg-brand-700 shadow-sm transition text-center"
          >
            Pesan
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

