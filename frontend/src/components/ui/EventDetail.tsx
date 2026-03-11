'use client';

import { useEffect, useCallback, useState } from 'react';
import {
  X,
  ExternalLink,
  MapPin,
  Calendar,
  AlertTriangle,
  Crosshair,
} from 'lucide-react';
import { cn, formatRelativeTime } from '@/lib/utils';
import {
  GeoEvent,
  CATEGORY_COLORS,
  getSeverityColor,
  getSentimentColor,
} from '@/types';

interface EventDetailProps {
  event: GeoEvent | null;
  onClose: () => void;
}

export function EventDetail({ event, onClose }: EventDetailProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (event) {
      requestAnimationFrame(() => setVisible(true));
    } else {
      setVisible(false);
    }
  }, [event]);

  const handleClose = useCallback(() => {
    setVisible(false);
    setTimeout(onClose, 300);
  }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleClose]);

  if (!event && !visible) return null;

  const severityColor = event ? getSeverityColor(event.severity) : '';
  const sentimentColor = event ? getSentimentColor(event.sentiment_score) : '';
  const categoryColor = event ? CATEGORY_COLORS[event.category] : '';

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Overlay */}
      <div
        className={cn(
          'absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300',
          visible ? 'opacity-100' : 'opacity-0',
        )}
        onClick={handleClose}
      />

      {/* Slide-in panel */}
      <div
        className={cn(
          'relative w-full max-w-md',
          'bg-gray-900/95 backdrop-blur-md',
          'border-l border-cyan-500/20',
          'shadow-[-5px_0_30px_rgba(6,182,212,0.08)]',
          'transition-transform duration-300 ease-out overflow-y-auto',
          visible ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        {event && (
          <div className="p-5 space-y-5">
            {/* Header */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: categoryColor,
                    boxShadow: `0 0 8px ${categoryColor}`,
                  }}
                />
                <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                  {event.category}
                </span>
              </div>
              <button
                onClick={handleClose}
                className="p-1 rounded hover:bg-gray-800 text-gray-500 hover:text-gray-300 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Title + description */}
            <h2 className="text-lg font-bold text-gray-100 leading-snug">
              {event.title}
            </h2>
            <p className="text-sm text-gray-400 leading-relaxed">
              {event.description}
            </p>

            {/* Severity visualization */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">Severity</span>
                <span
                  className="font-mono font-bold"
                  style={{ color: severityColor }}
                >
                  {event.severity}/10
                </span>
              </div>
              <div className="h-2 rounded-full bg-gray-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${event.severity * 10}%`,
                    backgroundColor: severityColor,
                    boxShadow: `0 0 8px ${severityColor}60`,
                  }}
                />
              </div>
            </div>

            {/* Sentiment visualization */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">Sentiment</span>
                <span
                  className="font-mono font-bold"
                  style={{ color: sentimentColor }}
                >
                  {event.sentiment_score > 0 ? '+' : ''}
                  {event.sentiment_score.toFixed(2)}{' '}
                  <span className="font-normal text-gray-500">
                    ({event.sentiment_label})
                  </span>
                </span>
              </div>
              <div className="h-2 rounded-full bg-gray-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${Math.min(Math.abs(event.sentiment_score) * 100, 100)}%`,
                    backgroundColor: sentimentColor,
                    boxShadow: `0 0 8px ${sentimentColor}60`,
                  }}
                />
              </div>
            </div>

            {/* Info grid */}
            <div className="grid grid-cols-2 gap-3">
              <InfoTile
                icon={<MapPin size={10} />}
                label="Location"
                primary={event.country}
                secondary={event.region}
              />
              <InfoTile
                icon={<Calendar size={10} />}
                label="Date"
                primary={formatRelativeTime(event.event_date)}
                secondary={new Date(event.event_date).toLocaleDateString()}
              />
              <InfoTile
                icon={<Crosshair size={10} />}
                label="Coordinates"
                primary={`${event.latitude.toFixed(4)}, ${event.longitude.toFixed(4)}`}
              />
              <InfoTile
                icon={<AlertTriangle size={10} />}
                label="Tension Score"
                primary={event.tension_score.toFixed(1)}
              />
            </div>

            {/* Source link */}
            <div className="pt-3 border-t border-cyan-500/10">
              <p className="text-[10px] text-gray-600 uppercase tracking-wider mb-1.5">
                Source
              </p>
              <a
                href={event.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-sm text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                {event.source_name}
                <ExternalLink size={12} />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function InfoTile({
  icon,
  label,
  primary,
  secondary,
}: {
  icon: React.ReactNode;
  label: string;
  primary: string;
  secondary?: string;
}) {
  return (
    <div className="p-2.5 rounded-lg bg-gray-800/50 border border-gray-700/40">
      <div className="flex items-center gap-1.5 text-gray-500 text-[10px] uppercase tracking-wider mb-1">
        {icon}
        {label}
      </div>
      <p className="text-sm font-mono text-gray-200 truncate">{primary}</p>
      {secondary && (
        <p className="text-xs text-gray-500 truncate">{secondary}</p>
      )}
    </div>
  );
}
