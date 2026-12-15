export async function writeAudit(connection, { attendanceId = null, entityType, entityId, adminUserId, action, previousValues = null, updatedValues = null, reason = null }) {
  await connection.execute(
    `INSERT INTO attendance_audit_logs
      (attendance_id, entity_type, entity_id, admin_user_id, action, previous_values, updated_values, reason)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [attendanceId, entityType, entityId, adminUserId, action,
      previousValues === null ? null : JSON.stringify(previousValues),
      updatedValues === null ? null : JSON.stringify(updatedValues), reason],
  );
}
