//block
//noreplace
/**
 * Name: cmdSyncIssuedPolicyStepMSN62
 * Purpose: Takes the workflow of an issued policy to its ACTIVE step (Activa) when issuing left it behind. Without it a policy issued by API with skipWorkflow:true, or issued before Borrador de Póliza, is active while its workflow stays in an earlier step, and Changes > New is disabled (MSN-000062, globaluat).
 * Author: AIDEN mission configurator, MSN-000062
 */
/*
 * Version: 1.0.0, 2026-12-24, MSN-000062 / AXX-17876.
 * Input: {policyId}. Called by trigger MSN62_ISSUED_POLICY_TO_ACTIVE after IssuePolicy; can also be run by hand to repair one policy.
 * Output: {ok: true, policyId, moved, from} or {ok: true, policyId, moved: false, skipped} or {ok: false, policyId, msg}.
 * Rules:
 *  - Moves only an active policy whose own process is open and not in entityState ACTIVE, in a workflow that has an ACTIVE step.
 *  - Uses GotoStep with the state name: it lands on the step and runs none of the steps in between. It does not issue again.
 *  - A policy already in Activa (normal issuance, renewals) is left as it is, with no extra history row.
 *  - Never throws: the policy is already issued when this runs, so a failure is returned and stays in the trigger log.
 * SQL justification: one LoadEntities read, no tracking, by policy id. The only write is GotoStep.
 */
try {
    const policyId = Number((context && context.policyId) || 0);
    if (!Number.isInteger(policyId) || policyId <= 0) return {ok: false, msg: 'Debe indicar una póliza válida para llevar su flujo a Activa.'};

    doCmd({cmd: 'LoadEntities', data: {
        entity: "LifePolicy p JOIN Proceso r ON r.id = p.processId JOIN Definition d ON d.id = r.definitionId",
        fields: "p.id,p.code,p.active,r.id AS processId,r.estado,r.entityState,r.finalizado," +
            "CASE WHEN r.entity = 'LifePolicy' AND r.entityId = CAST(p.id AS varchar(20)) THEN 1 ELSE 0 END AS ownProcess," +
            "CASE WHEN d.xml LIKE '%entityState=\"ACTIVE\"%' THEN 1 ELSE 0 END AS hasActiveStep",
        filter: `p.id=${policyId}`,
        noTracking: true
    }});
    if (!LoadEntities.ok || !Array.isArray(LoadEntities.outData)) {
        return {ok: false, policyId: policyId, msg: `No se pudo leer el flujo de la póliza ${policyId}: ${LoadEntities.msg || 'sin respuesta'}.`};
    }
    if (LoadEntities.outData.length !== 1) return {ok: true, policyId: policyId, moved: false, skipped: 'no workflow'};

    const row = LoadEntities.outData[0];
    const yes = value => value === true || value === 1;
    if (!yes(row.active)) return {ok: true, policyId: policyId, moved: false, skipped: 'not issued'};
    if (row.entityState === 'ACTIVE') return {ok: true, policyId: policyId, moved: false, skipped: 'already active'};
    if (yes(row.finalizado)) return {ok: true, policyId: policyId, moved: false, skipped: 'workflow ended'};
    if (!yes(row.ownProcess) || !yes(row.hasActiveStep)) return {ok: true, policyId: policyId, moved: false, skipped: 'workflow without an ACTIVE step'};

    doCmd({cmd: 'GotoStep', data: {procesoId: row.processId, estado: 'ACTIVE'}});
    if (!GotoStep.ok) {
        return {ok: false, policyId: policyId, msg: `La póliza ${row.code || policyId} está emitida, pero su flujo ${row.processId} sigue en «${row.estado}»: ${GotoStep.msg || 'no se pudo mover'}.`};
    }
    return {ok: true, policyId: policyId, processId: row.processId, moved: true, from: row.estado};
} catch (ex) {
    return {ok: false, msg: `No se pudo llevar el flujo de la póliza a Activa: ${ex.message || ex}`};
}
