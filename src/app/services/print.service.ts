import { Injectable } from '@angular/core';
import { SchoolProfile } from './school-store.service';

@Injectable({ providedIn: 'root' })
export class PrintService {
  private esc(v: unknown): string {
    return String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  private letterhead(p: SchoolProfile, tag: string, title: string, subtitle: string): string {
    return `
      <div class="header">
        <div class="brand">
          <div class="crest">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path d="m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8z"/>
            </svg>
          </div>
          <div>
            <h1>${this.esc(p.name)}</h1>
            <p>${this.esc(p.address)}</p>
            <p>${this.esc(p.email)} · ${this.esc(p.phone)} · Code: ${this.esc(p.code)}</p>
          </div>
        </div>
        <div class="doc-tag">
          <span>${this.esc(tag)}</span>
          <strong>${this.esc(title)}</strong>
          <small>${this.esc(subtitle)}</small>
        </div>
      </div>`;
  }

  private baseCss(pageSize: string, margin = '13mm'): string {
    return `
      @page { size: ${pageSize}; margin: ${margin}; }
      * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      body { margin: 0; font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif; color: #1b2b22; background: #fff; font-size: 12px; line-height: 1.45; }
      .sheet { border: 2px solid #1e3a6e; border-radius: 12px; padding: 20px 24px; }
      .header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 14px; border-bottom: 2px solid #e1e6f0; }
      .brand { display: flex; align-items: center; gap: 13px; }
      .crest { width: 48px; height: 48px; border-radius: 13px; background: #1e3a6e; color: #f0cf7d; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
      .brand h1 { margin: 0; font-size: 20px; color: #122447; letter-spacing: -0.02em; }
      .brand p { margin: 2px 0 0; font-size: 10.5px; color: #54627a; }
      .doc-tag { text-align: right; }
      .doc-tag span { display: inline-block; padding: 3px 11px; border-radius: 999px; background: #ebf0fa; color: #1e3a6e; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; }
      .doc-tag strong { display: block; font-size: 13.5px; margin-top: 5px; color: #1b2b22; }
      .doc-tag small { font-size: 10.5px; color: #6c7a71; }
      .meta-grid { margin-top: 14px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 9px 16px; background: #f6f8f5; border: 1px solid #e3e8e0; border-radius: 10px; padding: 12px 14px; }
      .meta-grid.four { grid-template-columns: repeat(4, 1fr); }
      .meta-grid small { display: block; font-size: 9px; text-transform: uppercase; letter-spacing: 0.06em; color: #6c7a71; font-weight: 700; margin-bottom: 1px; }
      .meta-grid strong { font-size: 12px; color: #1b2b22; }
      table { width: 100%; border-collapse: collapse; margin-top: 14px; border: 1px solid #d5ddd2; }
      thead th { background: #eef2ec; color: #36473c; font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.05em; padding: 8px 9px; border: 1px solid #d5ddd2; text-align: left; }
      tbody td { padding: 8px 9px; border: 1px solid #e6ebe4; font-size: 11.5px; vertical-align: middle; }
      .center { text-align: center; }
      .num { text-align: right; }
      .pill { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 10px; font-weight: 800; }
      .p-present, .p-sage, .p-paid { background: #e3f1df; color: #1d5139; }
      .p-late, .p-amber, .p-pending { background: #fcf1db; color: #9c6210; }
      .p-half-day, .p-violet { background: #efe9fb; color: #563599; }
      .p-absent, .p-rose, .p-overdue { background: #fbeae8; color: #a83c32; }
      .p-blue { background: #e5effa; color: #24588f; }
      .summary { margin-top: 14px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
      .sum-card { border: 1px solid #dde4da; border-radius: 9px; padding: 9px 10px; text-align: center; }
      .sum-card.highlight { background: #1e3a6e; border-color: #1e3a6e; color: #fff; }
      .sum-card small { display: block; font-size: 9px; text-transform: uppercase; letter-spacing: 0.06em; color: #6c7a93; font-weight: 700; }
      .sum-card.highlight small { color: #f0cf7d; }
      .sum-card strong { display: block; font-size: 17px; margin-top: 2px; }
      .sigs { margin-top: 32px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 26px; text-align: center; }
      .sig-line { border-top: 1px solid #8a998f; padding-top: 5px; font-size: 10.5px; font-weight: 600; color: #4a5a50; }
      .foot { margin-top: 18px; padding-top: 8px; border-top: 1px dashed #d5ddd2; display: flex; justify-content: space-between; font-size: 9.5px; color: #75847a; }
      .tt-cell { border-radius: 7px; padding: 6px 7px; }
      .tt-cell strong { display: block; font-size: 11px; }
      .tt-cell span { display: block; font-size: 9.5px; opacity: .88; }
      .tt-cell small { display: block; font-size: 9px; opacity: .72; }
    `;
  }

  private runPrint(title: string, bodyHtml: string, pageSize: string): void {
    const html = `<!doctype html><html><head><meta charset="utf-8" /><title>${this.esc(title)}</title><style>${this.baseCss(pageSize)}</style></head><body>${bodyHtml}</body></html>`;
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) {
      iframe.remove();
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => iframe.remove(), 1200);
    }, 220);
  }

  printAttendanceSheet(
    profile: SchoolProfile,
    opts: {
      classKey: string;
      date: string;
      classTeacher: string;
      rows: Array<{ rollNo: string; name: string; status: string; remarks: string; overallPct: number }>;
    }
  ): void {
    const present = opts.rows.filter((r) => r.status === 'present').length;
    const late = opts.rows.filter((r) => r.status === 'late').length;
    const halfDay = opts.rows.filter((r) => r.status === 'half-day').length;
    const absent = opts.rows.filter((r) => r.status === 'absent').length;
    const score = present + late + halfDay * 0.5;
    const rate = opts.rows.length ? Math.round((score / opts.rows.length) * 100) : 0;
    const issuedOn = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const label = (st: string) => (st === 'half-day' ? 'HALF DAY' : st.toUpperCase());

    const tableRows = opts.rows
      .map(
        (r, i) => `
      <tr>
        <td class="center">${i + 1}</td>
        <td><strong>${this.esc(r.rollNo)}</strong></td>
        <td>${this.esc(r.name)}</td>
        <td class="center"><span class="pill p-${this.esc(r.status)}">${this.esc(label(r.status))}</span></td>
        <td class="center">${r.overallPct}%</td>
        <td>${this.esc(r.remarks || '—')}</td>
      </tr>`
      )
      .join('');

    this.runPrint(
      `Attendance Register - ${opts.classKey} - ${opts.date}`,
      `<div class="sheet">
        ${this.letterhead(profile, 'Attendance Register', opts.classKey, `${profile.academicYear} · ${profile.term}`)}
        <div class="meta-grid">
          <div><small>Date</small><strong>${this.esc(opts.date)}</strong></div>
          <div><small>Attendance Mode</small><strong>Whole Day (Class Register)</strong></div>
          <div><small>Class Teacher</small><strong>${this.esc(opts.classTeacher)}</strong></div>
        </div>
        <div class="summary" style="grid-template-columns:repeat(5,1fr)">
          <div class="sum-card highlight"><small>Attendance Rate</small><strong>${rate}%</strong></div>
          <div class="sum-card"><small>Present</small><strong>${present}</strong></div>
          <div class="sum-card"><small>Late</small><strong>${late}</strong></div>
          <div class="sum-card"><small>Half Day</small><strong>${halfDay}</strong></div>
          <div class="sum-card"><small>Absent</small><strong>${absent}</strong></div>
        </div>
        <table>
          <thead><tr><th class="center" style="width:42px">#</th><th style="width:90px">Roll No</th><th>Student Name</th><th class="center" style="width:110px">Status</th><th class="center" style="width:85px">Term %</th><th>Remarks</th></tr></thead>
          <tbody>${tableRows}</tbody>
        </table>
        <div class="sigs" style="grid-template-columns:1fr 1fr">
          <div class="sig-line">Class Teacher (${this.esc(opts.classTeacher)})</div>
          <div class="sig-line">Principal (${this.esc(profile.principal)})</div>
        </div>
        <div class="foot"><span>Printed on: ${issuedOn}</span><span>Official Whole-Day Attendance Register</span><span>${this.esc(profile.name)}</span></div>
      </div>`,
      'A4 portrait'
    );
  }

  printTimetable(
    profile: SchoolProfile,
    classKey: string,
    days: string[],
    periods: Array<{ num: number; time: string }>,
    slots: Array<{ day: string; period: number; subject: string; teacher: string; room: string; tone: string }>
  ): void {
    const bgMap: Record<string, string> = {
      sage: '#e8f2e5',
      blue: '#e5effa',
      amber: '#fcf2df',
      violet: '#eee8fb',
      teal: '#e2f4f1',
      rose: '#fbeae8',
    };
    const fgMap: Record<string, string> = {
      sage: '#1f4f38',
      blue: '#24588f',
      amber: '#8c570e',
      violet: '#513b8c',
      teal: '#186359',
      rose: '#9e382e',
    };

    const headCols = days.map((d) => `<th class="center">${this.esc(d)}</th>`).join('');
    const bodyRows = periods
      .map((p) => {
        const cols = days
          .map((d) => {
            const slot = slots.find((s) => s.day === d && s.period === p.num);
            if (!slot) return `<td class="center" style="color:#b0bbb3">—</td>`;
            return `<td style="padding:5px"><div class="tt-cell" style="background:${bgMap[slot.tone] || '#f4f6f3'};color:${fgMap[slot.tone] || '#1b2b22'}"><strong>${this.esc(slot.subject)}</strong><span>${this.esc(slot.teacher)}</span><small>${this.esc(slot.room)}</small></div></td>`;
          })
          .join('');
        return `<tr><td style="background:#f6f8f5;width:96px"><strong>P${p.num}</strong><div style="font-size:9.5px;color:#6c7a71">${this.esc(p.time)}</div></td>${cols}</tr>`;
      })
      .join('');

    const issuedOn = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    this.runPrint(
      `Timetable - ${classKey}`,
      `<div class="sheet">
        ${this.letterhead(profile, 'Weekly Timetable', classKey, `${profile.academicYear} · ${profile.term}`)}
        <table>
          <thead><tr><th>Period</th>${headCols}</tr></thead>
          <tbody>${bodyRows}</tbody>
        </table>
        <div class="sigs" style="margin-top:26px">
          <div class="sig-line">Timetable Coordinator</div>
          <div class="sig-line">Class Teacher</div>
          <div class="sig-line">Principal (${this.esc(profile.principal)})</div>
        </div>
        <div class="foot"><span>Issued on: ${issuedOn}</span><span>Official Weekly Class Schedule</span><span>${this.esc(profile.name)}</span></div>
      </div>`,
      'A4 landscape'
    );
  }

  printExamSchedule(
    profile: SchoolProfile,
    exams: Array<{ title: string; classKey: string; subject: string; term: string; date: string; maxMarks: number; passingMarks: number; status: string }>
  ): void {
    const issuedOn = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const rows = exams
      .map(
        (e, i) => `
      <tr>
        <td class="center">${i + 1}</td>
        <td><strong>${this.esc(e.date)}</strong></td>
        <td>${this.esc(e.classKey)}</td>
        <td><strong>${this.esc(e.subject)}</strong></td>
        <td>${this.esc(e.title)}</td>
        <td class="center">${this.esc(e.term)}</td>
        <td class="center">${e.maxMarks} / ${e.passingMarks}</td>
        <td class="center"><span class="pill p-${e.status === 'completed' ? 'sage' : 'blue'}">${this.esc(e.status.toUpperCase())}</span></td>
      </tr>`
      )
      .join('');

    this.runPrint(
      'Exam Timetable',
      `<div class="sheet">
        ${this.letterhead(profile, 'Exam Timetable', 'Official Assessment Schedule', `${profile.academicYear} · ${profile.term}`)}
        <table>
          <thead><tr><th class="center" style="width:40px">#</th><th style="width:100px">Date</th><th style="width:92px">Class</th><th>Subject</th><th>Assessment Title</th><th class="center">Term</th><th class="center">Max / Pass</th><th class="center">Status</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="sigs">
          <div class="sig-line">Controller of Examinations</div>
          <div class="sig-line">Academic Coordinator</div>
          <div class="sig-line">Principal (${this.esc(profile.principal)})</div>
        </div>
        <div class="foot"><span>Issued on: ${issuedOn}</span><span>Official Examination Notice</span><span>${this.esc(profile.name)}</span></div>
      </div>`,
      'A4 portrait'
    );
  }

  printMonthlyRegister(
    profile: SchoolProfile,
    opts: {
      tag: string;
      title: string;
      subtitle: string;
      monthLabel: string;
      includeLeave?: boolean;
      includeHalfDay?: boolean;
      days: Array<{ day: number; weekday: string; isSunday: boolean; isHoliday?: boolean }>;
      rows: Array<{
        code: string;
        name: string;
        sub?: string;
        cells: Array<'present' | 'late' | 'half-day' | 'absent' | 'on-leave' | 'sunday' | 'holiday' | 'none'>;
        present: number;
        late: number;
        halfDay?: number;
        leave?: number;
        absent: number;
        pct: number;
      }>;
      dailyTotals: Array<number | string>;
    }
  ): void {
    const issuedOn = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const dayHead = opts.days
      .map(
        (d) =>
          `<th class="center" style="padding:4px 2px;font-size:8px;${d.isHoliday ? 'background:#f8eedd;color:#8a5610' : d.isSunday ? 'background:#f0ece8;color:#9b5b4a' : ''}"><div>${d.day}</div><div style="font-weight:500;opacity:.75">${d.weekday}</div></th>`
      )
      .join('');

    const codeLabel = (c: string) =>
      c === 'present' ? 'P' : c === 'late' ? 'L' : c === 'half-day' ? 'H' : c === 'absent' ? 'A' : c === 'on-leave' ? 'LV' : c === 'holiday' ? 'HO' : c === 'sunday' ? 'S' : '·';
    const cellStyle = (c: string) => {
      if (c === 'present') return 'color:#1d5139;font-weight:800;background:#f3faf1';
      if (c === 'late') return 'color:#9c6210;font-weight:800;background:#fdf6e6';
      if (c === 'half-day') return 'color:#563599;font-weight:800;background:#f3eefc';
      if (c === 'absent') return 'color:#a83c32;font-weight:800;background:#fceeed';
      if (c === 'on-leave') return 'color:#24588f;font-weight:800;background:#edf4fc';
      if (c === 'holiday') return 'color:#8a5610;font-weight:800;background:#fbf0db;font-size:7px';
      if (c === 'sunday') return 'color:#b59e97;background:#f6f3f0;font-size:7.5px';
      return 'color:#c3ccc5';
    };

    const bodyRows = opts.rows
      .map(
        (r) => `
      <tr>
        <td style="padding:4px 5px;font-size:9px;white-space:nowrap"><strong>${this.esc(r.code)}</strong></td>
        <td style="padding:4px 6px;font-size:9.5px;white-space:nowrap"><strong>${this.esc(r.name)}</strong>${r.sub ? `<div style="font-size:7.5px;color:#6c7a71">${this.esc(r.sub)}</div>` : ''}</td>
        ${r.cells.map((c) => `<td class="center" style="padding:3px 1px;font-size:8.5px;${cellStyle(c)}">${codeLabel(c)}</td>`).join('')}
        <td class="center" style="padding:4px 3px;font-size:9px;font-weight:700;color:#1d5139;background:#f5f8f4">${r.present}</td>
        <td class="center" style="padding:4px 3px;font-size:9px;font-weight:700;color:#9c6210;background:#f5f8f4">${r.late}</td>
        ${opts.includeHalfDay ? `<td class="center" style="padding:4px 3px;font-size:9px;font-weight:700;color:#563599;background:#f5f8f4">${r.halfDay ?? 0}</td>` : ''}
        ${opts.includeLeave ? `<td class="center" style="padding:4px 3px;font-size:9px;font-weight:700;color:#24588f;background:#f5f8f4">${r.leave ?? 0}</td>` : ''}
        <td class="center" style="padding:4px 3px;font-size:9px;font-weight:700;color:#a83c32;background:#f5f8f4">${r.absent}</td>
        <td class="center" style="padding:4px 4px;font-size:9px;font-weight:800;color:${r.pct < 80 ? '#a83c32' : '#1b2b22'};background:#eef2ec">${r.pct}%</td>
      </tr>`
      )
      .join('');

    const totalCols = opts.dailyTotals
      .map((v) => `<td class="center" style="padding:4px 1px;font-size:8px;font-weight:700;color:#35463b;background:#eef2ec">${v}</td>`)
      .join('');
    const tailSpan = 4 + (opts.includeLeave ? 1 : 0) + (opts.includeHalfDay ? 1 : 0);

    this.runPrint(
      `${opts.title} - ${opts.monthLabel}`,
      `<div class="sheet" style="padding:14px 16px">
        ${this.letterhead(profile, opts.tag, opts.title, `${opts.monthLabel} · ${opts.subtitle}`)}
        <table style="margin-top:10px;table-layout:auto">
          <thead>
            <tr>
              <th style="padding:4px 5px;font-size:8px">ID</th>
              <th style="padding:4px 6px;font-size:8px">Name</th>
              ${dayHead}
              <th class="center" style="padding:4px 3px;font-size:8px;background:#e3f1df;color:#1d5139">P</th>
              <th class="center" style="padding:4px 3px;font-size:8px;background:#fcf1db;color:#9c6210">L</th>
              ${opts.includeHalfDay ? '<th class="center" style="padding:4px 3px;font-size:8px;background:#efe9fb;color:#563599">H</th>' : ''}
              ${opts.includeLeave ? '<th class="center" style="padding:4px 3px;font-size:8px;background:#e5effa;color:#24588f">LV</th>' : ''}
              <th class="center" style="padding:4px 3px;font-size:8px;background:#fbeae8;color:#a83c32">A</th>
              <th class="center" style="padding:4px 4px;font-size:8px">%</th>
            </tr>
          </thead>
          <tbody>
            ${bodyRows}
            <tr>
              <td colspan="2" style="padding:4px 6px;font-size:8.5px;font-weight:800;background:#eef2ec;color:#1f3327">Daily Present Total</td>
              ${totalCols}
              <td colspan="${tailSpan}" style="background:#eef2ec"></td>
            </tr>
          </tbody>
        </table>
        <div style="margin-top:8px;font-size:8.5px;color:#5c6b61;display:flex;gap:14px;flex-wrap:wrap">
          <span><strong style="color:#1d5139">P</strong> = Present</span>
          <span><strong style="color:#9c6210">L</strong> = Late</span>
          ${opts.includeHalfDay ? '<span><strong style="color:#563599">H</strong> = Half Day (0.5)</span>' : ''}
          ${opts.includeLeave ? '<span><strong style="color:#24588f">LV</strong> = On Leave</span>' : ''}
          <span><strong style="color:#a83c32">A</strong> = Absent</span>
          <span><strong style="color:#8a5610">HO</strong> = Declared Holiday</span>
          <span><strong style="color:#9b5b4a">S</strong> = Sat / Sun Holiday</span>
          <span><strong>·</strong> = Not Marked</span>
        </div>
        <div class="sigs" style="margin-top:22px">
          <div class="sig-line">${opts.includeLeave ? 'HR / Admin Officer' : 'Class Teacher'}</div>
          <div class="sig-line">Academic Coordinator</div>
          <div class="sig-line">Principal (${this.esc(profile.principal)})</div>
        </div>
        <div class="foot"><span>Printed on: ${issuedOn}</span><span>Official Monthly Attendance Register</span><span>${this.esc(profile.name)}</span></div>
      </div>`,
      'A4 landscape'
    );
  }

  printStudentCertificate(
    profile: SchoolProfile,
    student: { name: string; class: string; rollNumber: string; parentName: string; dateOfBirth: string; admissionDate: string; address: string },
    type: 'bonafide' | 'tc'
  ): void {
    const issuedOn = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
    const certNo = `${type === 'tc' ? 'NVM/TC' : 'NVM/BF'}/2026/${student.rollNumber.replace(/[^A-Z0-9]/gi, '')}`;
    const isTC = type === 'tc';
    const title = isTC ? 'TRANSFER CERTIFICATE' : 'BONAFIDE CERTIFICATE';
    const bodyText = isTC
      ? `This is to certify that <strong>${this.esc(student.name)}</strong>, ward of <strong>Shri / Smt. ${this.esc(student.parentName)}</strong>, bearing Roll No. <strong>${this.esc(student.rollNumber)}</strong> (Date of Birth: <strong>${this.esc(student.dateOfBirth)}</strong>), was a bonafide student of <strong>${this.esc(profile.name)}</strong> admitted on <strong>${this.esc(student.admissionDate)}</strong>. During their tenure in <strong>${this.esc(student.class)}</strong>, their conduct and character were found to be <strong>GOOD</strong>. This Transfer Certificate is issued upon parent request with all school dues cleared.`
      : `This is to certify that <strong>${this.esc(student.name)}</strong>, ward of <strong>Shri / Smt. ${this.esc(student.parentName)}</strong>, residing at <em>${this.esc(student.address)}</em>, is a bonafide student of <strong>${this.esc(profile.name)}</strong> studying in <strong>${this.esc(student.class)}</strong> (Roll No. <strong>${this.esc(student.rollNumber)}</strong>) during the academic session <strong>${this.esc(profile.academicYear)}</strong>. According to school records, the student's date of birth is <strong>${this.esc(student.dateOfBirth)}</strong>. This certificate is issued for official verification purposes.`;

    this.runPrint(
      `${title} - ${student.name}`,
      `<div class="sheet" style="padding:32px 38px;border:3px double #1e3a6e;min-height:245mm;display:flex;flex-direction:column;justify-content:space-between">
        <div>
          ${this.letterhead(profile, isTC ? 'Official TC' : 'Official Certificate', certNo, `Issued: ${issuedOn}`)}
          <div style="text-align:center;margin:34px 0 26px">
            <div style="display:inline-block;padding:8px 26px;border-radius:999px;background:#fcf4e1;border:1.5px solid #d4a94e;color:#1e3a6e;font-size:18px;font-weight:800;letter-spacing:0.12em">
              ${title}
            </div>
            <p style="margin-top:8px;font-size:11px;color:#6c7a93">TO WHOMSOEVER IT MAY CONCERN</p>
          </div>
          <p style="font-size:14px;line-height:2.05;color:#18243b;text-align:justify;margin:0 8px">
            ${bodyText}
          </p>
          <div class="meta-grid" style="margin-top:30px">
            <div><small>Student Name</small><strong>${this.esc(student.name)}</strong></div>
            <div><small>Class / Section</small><strong>${this.esc(student.class)}</strong></div>
            <div><small>Roll Number</small><strong>${this.esc(student.rollNumber)}</strong></div>
            <div><small>Father / Guardian</small><strong>${this.esc(student.parentName)}</strong></div>
            <div><small>Date of Birth</small><strong>${this.esc(student.dateOfBirth)}</strong></div>
            <div><small>Admission Date</small><strong>${this.esc(student.admissionDate)}</strong></div>
          </div>
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:46px;padding:0 8px">
            <div style="text-align:center;width:160px"><div class="sig-line">Class Teacher</div></div>
            <div style="width:94px;height:94px;border-radius:50%;border:1.5px dashed #c9972c;display:flex;align-items:center;justify-content:center;text-align:center;font-size:9px;font-weight:700;color:#a0771e">SCHOOL<br/>SEAL</div>
            <div style="text-align:center;width:185px"><div class="sig-line">Principal (${this.esc(profile.principal)})</div></div>
          </div>
          <div class="foot" style="margin-top:26px"><span>Certificate No: ${this.esc(certNo)}</span><span>CBSE Affiliation: ${this.esc(profile.code)}</span><span>${this.esc(profile.name)}</span></div>
        </div>
      </div>`,
      'A4 portrait'
    );
  }
}
