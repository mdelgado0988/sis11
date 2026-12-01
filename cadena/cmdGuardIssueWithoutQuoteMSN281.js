//block
//noreplace
/**
 * Name: cmdGuardIssueWithoutQuoteMSN281
 * Purpose: Interceptor chain of trigger MSN281_ISSUE_WITHOUT_QUOTE (IssuePolicy, every product and line). Refuses to issue a policy that has no saved quote (no Quoted/Cotizado event of type ACTION, or of type Cotizado as the renewal batch quote leaves it) or no payment plan installment. Without it a policy whose quote never saved is issued with premium, coverages and billing at 0 (RT-CAR-000166, MSN-000281, globaluat).
 * Author: AIDEN mission configurator, MSN-000281
 */
/*
 * Version: 1.1.0, 2026-11-30, MSN-000296: the renewal batch quote counts as a saved quote (event type Cotizado).
 *   1.0.0, 2026-11-27, MSN-000281 / AXX-12056.
 * Input: interceptor form {data: <IssuePolicy data>, command: 'IssuePolicy'}, or {policyId} for a dry run.
 * Output: {ok: true, policyId, quotes, installments} or {ok: false, msg, policyId, quotes, installments}.
 * Rules:
 *  - A saved quote is a PolicyEvent named Quoted or Cotizado of type ACTION or Cotizado. QuotePolicy writes it as type ACTION,
 *    in the user's language, only when it saves. The renewal batch quote (chain cmdQuotePreview, view 34) then relabels that
 *    event to type and name Cotizado with the requesting user, only after its QuotePolicy answered ok. Before 1.1.0 only type
 *    ACTION counted, and every batch-quoted renewal was refused at issuance (batch 1172, MSN-000296).
 *    Measured on 2026-11-27: every policy issued since 2026-09-01 has one, except 6 issued with no quote.
 *  - An installment is any PayPlan row of the policy. QuotePolicy builds the plan before it saves; IssuePolicy does not build it.
 *  - Zero premium alone is not refused: several products issue quoted policies at 0 with a payment plan.
 *  - Never throws: an exception inside an interceptor lets the command through. Any read failure refuses.
 * SQL justification: one LoadEntities read, no tracking, two counts by policy id. No writes.
 */
try {
    const ctx = context || {};
    const data = ctx.command ? (ctx.data || {}) : ctx;
    const policyId = Number(data.policyId || 0);
    if (!Number.isInteger(policyId) || policyId <= 0) {
        return {ok: false, msg: 'Debe indicar una póliza válida para validar que tenga una cotización guardada antes de emitirla.'};
    }

    doCmd({cmd: 'LoadEntities', data: {
        entity: 'LifePolicy p',
        fields: "p.id,p.code," +
            "(SELECT COUNT(*) FROM PolicyEvent e WHERE e.lifePolicyId=p.id AND e.type IN ('ACTION','Cotizado') AND e.name IN ('Quoted','Cotizado')) AS quotes," +
            "(SELECT COUNT(*) FROM PayPlan x WHERE x.lifePolicyId=p.id) AS installments",
        filter: `p.id=${policyId}`,
        noTracking: true
    }});
    if (!LoadEntities.ok || !Array.isArray(LoadEntities.outData)) {
        return {ok: false, policyId: policyId,
            msg: `No se pudo validar la cotización de la póliza ${policyId} antes de emitirla: ${LoadEntities.msg || 'no se pudo leer la póliza'}.`};
    }
    if (LoadEntities.outData.length !== 1) {
        return {ok: false, policyId: policyId, msg: `No se encontró la póliza ${policyId} para validar su cotización antes de emitirla.`};
    }

    const policy = LoadEntities.outData[0];
    const quotes = Number(policy.quotes || 0);
    const installments = Number(policy.installments || 0);
    if (quotes > 0 && installments > 0) return {ok: true, policyId: policyId, quotes: quotes, installments: installments};

    const missing = [];
    if (quotes <= 0) missing.push('no tiene ninguna cotización guardada');
    if (installments <= 0) missing.push('no tiene plan de pagos');
    return {ok: false, policyId: policyId, quotes: quotes, installments: installments,
        msg: `No se puede emitir la póliza ${policy.code || policyId}: ${missing.join(' y ')}, por lo que se emitiría con prima, coberturas y facturación en cero. ` +
            `Vuelva con «Anterior» hasta el paso de cotización, presione «Cotizar» y espere a que termine antes de emitir.`};
} catch (ex) {
    return {ok: false, msg: `No se pudo validar la cotización de la póliza antes de emitirla: ${ex.message || ex}`};
}
