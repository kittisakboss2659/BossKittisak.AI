"use client";
import React from 'react';

function getPasswordScore(value: string) {
  if (!value) return 0;

  let score = value.length >= 8 ? 1 : 0;
  if (value.length >= 12) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  return Math.min(score, 4);
}

export default function PasswordStrength({ value }:{ value:string }){
  const score = getPasswordScore(value);
  const labels = ['Very weak','Weak','Fair','Good','Strong'];
  const colors = ['bg-red-500','bg-orange-400','bg-yellow-400','bg-green-400','bg-green-600'];
  return (
    <div className="mt-2">
      <div className="h-2 w-full bg-slate-900/[0.03] rounded overflow-hidden">
        <div className={`h-2 ${colors[score]} rounded`} style={{ width: `${(score+1)*20}%` }} />
      </div>
      <div className="text-xs text-slate-500 mt-1">{labels[score]}</div>
    </div>
  );
}
