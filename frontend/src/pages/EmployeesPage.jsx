import { useCallback, useEffect, useMemo, useState } from 'react';
import { KeyRound, MoreHorizontal, Plus, Search, UserRound, UserRoundCheck, UserRoundX, X } from 'lucide-react';
import { api } from '../services/api';
import SectionHeading from '../components/SectionHeading';
import StatCard from '../components/StatCard';

const empty = { employeeId: '', name: '', email: '', phone: '', department: '', designation: '', officeId: '', password: '' };
function Modal({ title, onClose, children }) { return <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}><section className="dialog"><div className="dialog-header"><div><div className="section-eyebrow">TEAM DIRECTORY</div><h2>{title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button></div>{children}</section></div>; }

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]); const [offices, setOffices] = useState([]); const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const [modal, setModal] = useState(''); const [selected, setSelected] = useState(null); const [form, setForm] = useState(empty); const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    setLoading(true);
    try { const [e,o] = await Promise.all([api.get('/employees'),api.get('/offices')]); setEmployees(e.data.data.employees); setOffices(o.data.data.offices.filter(item=>item.isActive)); setError(''); }
    catch (e) { setError(e.response?.data?.error?.message || 'Could not load employees.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  const filtered = useMemo(() => employees.filter(item => `${item.name} ${item.email} ${item.employeeId} ${item.department || ''}`.toLowerCase().includes(query.toLowerCase())), [employees, query]);
  function openCreate() { setSelected(null); setForm(empty); setError(''); setNotice(''); setModal('employee'); }
  function openEdit(employee) { setSelected(employee); setForm({ employeeId: employee.employeeId || '', name: employee.name, email: employee.email, phone: employee.phone || '', department: employee.department || '', designation: employee.designation || '', officeId: String(employee.officeId || ''), password: '' }); setError(''); setModal('employee'); }
  async function save(event) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      const payload = { ...form, officeId: Number(form.officeId) };
      if (selected) { delete payload.password; await api.put(`/employees/${selected.id}`, payload); setNotice('Employee details updated.'); }
      else { await api.post('/employees', payload); setNotice('Employee added. Share the login details with them privately.'); }
      setModal(''); await refresh();
    } catch (e) { setError(e.response?.data?.error?.message || 'Could not save the employee. Check that the email and employee ID are unique.'); }
    finally { setBusy(false); }
  }
  async function toggle(employee) {
    const next = !employee.isActive;
    try { await api.patch(`/employees/${employee.id}/status`, { isActive: next }); setNotice(next ? `${employee.name} account activated.` : `${employee.name} account deactivated.`); await refresh(); }
    catch (e) { setError(e.response?.data?.error?.message || 'Could not update the employee account.'); }
  }
  function openReset(employee) { setSelected(employee); setForm({ password: '' }); setError(''); setModal('password'); }
  async function resetPassword(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { await api.patch(`/employees/${selected.id}/password`, { password: form.password }); setModal(''); setNotice(`Password reset for ${selected.name}. Share it privately.`); }
    catch (e) { setError(e.response?.data?.error?.message || 'Could not reset the password.'); }
    finally { setBusy(false); }
  }
  const activeCount = employees.filter(item=>item.isActive).length;
  return <>
    <SectionHeading eyebrow="PEOPLE & ACCESS" title="Employees" description="Manage team accounts and their assigned office locations." action={<button className="button button-primary" onClick={openCreate}><Plus size={17} /> Add employee</button>} />
    <div className="stats-grid stats-grid-3 employee-summary"><StatCard label="Team members" value={employees.length} note="All employee accounts" icon={UserRound} tone="blue"/><StatCard label="Active" value={activeCount} note="Can sign in and mark attendance" icon={UserRoundCheck} tone="green"/><StatCard label="Inactive" value={employees.length-activeCount} note="Access is disabled" icon={UserRoundX} tone="gray"/></div>
    {notice && <div className="notice notice-spaced">{notice}<button className="inline-action" onClick={()=>setNotice('')}>Dismiss</button></div>}{error && !modal && <div className="alert">{error}<button className="inline-action" onClick={refresh}>Retry</button></div>}
    <section className="panel"><div className="panel-heading"><div><div className="section-eyebrow">DIRECTORY</div><h2>Team directory</h2><p>Employee access is managed by administrators.</p></div><span className="record-count">{filtered.length} employees</span></div>
      <div className="toolbar"><label className="search-field"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by name, email, ID, or department" /></label></div>
      {loading ? <div className="loading-card"><span className="spinner" /> Loading employees…</div> : filtered.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>EMPLOYEE</th><th>DEPARTMENT</th><th>OFFICE</th><th>STATUS</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{filtered.map(employee=><tr key={employee.id}><td><div className="employee-cell"><span className="employee-avatar">{employee.name.slice(0,1).toUpperCase()}</span><span><strong>{employee.name}</strong><small className="cell-sub">{employee.employeeId} · {employee.email}</small></span></div></td><td>{employee.department || '—'}<small className="cell-sub">{employee.designation || ''}</small></td><td>{employee.officeName || <span className="warning-text">No office assigned</span>}</td><td><span className={`table-status ${employee.isActive?'complete':'disabled'}`}>{employee.isActive?'Active':'Inactive'}</span></td><td><div className="table-actions"><button className="quiet-icon" onClick={()=>openEdit(employee)} title="Edit employee" aria-label={`Edit ${employee.name}`}><MoreHorizontal size={18}/></button><button className="quiet-icon" onClick={()=>openReset(employee)} title="Reset password" aria-label={`Reset ${employee.name} password`}><KeyRound size={16}/></button><button className="text-button" onClick={()=>toggle(employee)}>{employee.isActive?'Deactivate':'Activate'}</button></div></td></tr>)}</tbody></table></div> : <div className="empty-state"><span className="empty-state-icon"><UserRound size={20}/></span><strong>{employees.length?'No employees match your search':'No employee accounts yet'}</strong><p>{employees.length?'Try a different search term.':'Add your first employee to start using attendance.'}</p>{!employees.length && <button className="button button-secondary" onClick={openCreate}><Plus size={16}/> Add first employee</button>}</div>}
    </section>

    {modal==='employee' && <Modal title={selected?'Edit employee':'Add employee'} onClose={()=>setModal('')}><form className="form-grid" onSubmit={save}>
      <label>Employee ID<input required maxLength={40} value={form.employeeId} onChange={e=>setForm({...form,employeeId:e.target.value})} placeholder="e.g. NS-1042" /></label>
      <label>Full name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Employee name" /></label>
      <label>Email address<input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="name@company.com" /></label>
      <label>Phone <span className="field-optional">Optional</span><input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="Phone number" /></label>
      <label>Department<input value={form.department} onChange={e=>setForm({...form,department:e.target.value})} placeholder="e.g. Operations" /></label>
      <label>Designation<input value={form.designation} onChange={e=>setForm({...form,designation:e.target.value})} placeholder="e.g. Associate" /></label>
      <label className="field-span-2">Assigned office<select required value={form.officeId} onChange={e=>setForm({...form,officeId:e.target.value})}><option value="">Choose an active office</option>{offices.map(office=><option key={office.id} value={office.id}>{office.officeName}</option>)}</select>{!offices.length && <small className="field-help">Create an active office location first.</small>}</label>
      {!selected && <label className="field-span-2">Initial password<input type="password" required minLength={12} autoComplete="new-password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="At least 12 characters"/><small className="field-help">Give this initial password to the employee privately.</small></label>}
      {error && <div className="alert field-span-2">{error}</div>}<div className="dialog-actions field-span-2"><button className="button button-secondary" type="button" onClick={()=>setModal('')}>Cancel</button><button className="button button-primary" disabled={busy||!offices.length}>{busy?'Saving…':selected?'Save changes':'Create employee'}</button></div>
    </form></Modal>}
    {modal==='password' && <Modal title={`Reset ${selected?.name}’s password`} onClose={()=>setModal('')}><form className="form-grid" onSubmit={resetPassword}><label className="field-span-2">New temporary password<input type="password" required minLength={12} autoFocus value={form.password||''} onChange={e=>setForm({...form,password:e.target.value})} placeholder="At least 12 characters"/><small className="field-help">Their existing sessions will be signed out. Share the new password privately.</small></label>{error&&<div className="alert field-span-2">{error}</div>}<div className="dialog-actions field-span-2"><button type="button" className="button button-secondary" onClick={()=>setModal('')}>Cancel</button><button className="button button-primary" disabled={busy}>{busy?'Resetting…':'Reset password'}</button></div></form></Modal>}
  </>;
}
