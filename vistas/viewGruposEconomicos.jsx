/**
 * @author aiden_sa_3
 * @created 2026-09-03
 * @summary Mantenimiento del catálogo de grupos económicos (cfgGrupoEconomico)
 * @name viewGruposEconomicos
 * @version 1.1.0
 * @issue AXX-233
 */
() => {
  const { useState, useEffect } = React;
  const { Table, Button, Modal, Input, Select, Card, Space, Alert, Tag, Popconfirm, message } = A;

  const TABLE_NAME = 'cfgGrupoEconomico';
  const HEADER = ['Id', 'Nombre', 'Vigente'];
  const MAX_NOMBRE = 200;
  // Marca que el formulario 609 escribe en el contacto. Permite localizar
  // los contactos de un grupo sin depender del orden de serialización.
  const tagOf = (id) => 'GEC#' + id + '#';

  const [rows, setRows] = useState([]);
  const [tableId, setTableId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [nombre, setNombre] = useState('');
  const [vigente, setVigente] = useState('1');
  const [formError, setFormError] = useState(null);
  const [loadError, setLoadError] = useState(null);

  // ---------- lectura ----------
  const parseRows = (outData) => {
    const arr = Array.isArray(outData) ? outData : [];
    return arr
      .slice(1)
      .filter((r) => Array.isArray(r) && r.some((c) => c !== null && String(c).trim() !== ''))
      .map((r) => ({
        Id: String(r[0] === null || r[0] === undefined ? '' : r[0]).trim(),
        Nombre: String(r[1] === null || r[1] === undefined ? '' : r[1]).trim(),
        Vigente: String(r[2] === null || r[2] === undefined ? '' : r[2]).trim() === '1' ? '1' : '0',
      }));
  };

  const readFresh = () =>
    exe('GetFullTable', { table: TABLE_NAME }).then((r) => {
      if (!r.ok) throw new Error(r.msg || 'No se pudo leer el catálogo');
      return parseRows(r.outData);
    });

  const load = () => {
    setLoading(true);
    setLoadError(null);
    return exe('GetTableNames', {})
      .then((r) => {
        const t = (r.outData || []).filter((x) => x.name === TABLE_NAME)[0];
        if (!t) throw new Error('No existe la tabla ' + TABLE_NAME + ' en este ambiente');
        setTableId(t.id);
        return readFresh();
      })
      .then(setRows)
      .catch((e) => setLoadError(String(e.message || e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  // ---------- escritura ----------
  // AddOrUpdateTable reemplaza la tabla entera: se relee siempre justo antes
  // de escribir para no pisar lo que otro usuario haya guardado.
  const persist = (list) => {
    const data = [HEADER].concat(
      list.map((x) => [String(x.Id), String(x.Nombre), String(x.Vigente)])
    );
    return exe('AddOrUpdateTable', {
      id: tableId,
      name: TABLE_NAME,
      data: JSON.stringify(data),
    }).then((r) => {
      if (!r.ok) throw new Error(r.msg || 'No se pudo guardar');
      return r;
    });
  };

  const nextId = (list) => {
    const nums = list.map((x) => parseInt(x.Id, 10)).filter((n) => !isNaN(n));
    return nums.length === 0 ? 1 : Math.max.apply(null, nums) + 1;
  };

  // ---------- alta / edición ----------
  const openNew = () => {
    setEditing(null); setNombre(''); setVigente('1'); setFormError(null); setOpen(true);
  };
  const openEdit = (row) => {
    setEditing(row); setNombre(row.Nombre); setVigente(row.Vigente); setFormError(null); setOpen(true);
  };

  const validate = (value) => {
    const v = String(value === null || value === undefined ? '' : value).trim();
    if (!v) return 'El nombre es obligatorio.';
    if (v.length > MAX_NOMBRE) {
      return 'El nombre no puede superar ' + MAX_NOMBRE + ' caracteres: tiene ' + v.length +
        '. Recórtelo antes de guardar — no se guarda cortado.';
    }
    return null;
  };

  const largo = String(nombre || '').trim().length;
  const excedido = largo > MAX_NOMBRE;

  const persistSave = () => {
    const err = validate(nombre);
    if (err) { setFormError(err); return; }   // conserva lo capturado: no cierra el modal
    setBusy(true);
    setFormError(null);
    readFresh()
      .then((fresh) => {
        let list;
        if (editing) {
          if (!fresh.some((x) => x.Id === editing.Id)) {
            throw new Error('El grupo ' + editing.Id + ' ya no existe: fue eliminado por otro usuario.');
          }
          list = fresh.map((x) =>
            x.Id === editing.Id
              ? { Id: x.Id, Nombre: String(nombre).trim(), Vigente: vigente }
              : x
          );
        } else {
          const id = nextId(fresh);
          if (fresh.some((x) => String(x.Id) === String(id))) {
            throw new Error('El Id ' + id + ' ya está en uso. Reintente.');
          }
          list = fresh.concat([{ Id: String(id), Nombre: String(nombre).trim(), Vigente: vigente }]);
        }
        return persist(list).then(() => list);
      })
      .then((list) => {
        setRows(list);
        setOpen(false);
        message.success(editing ? 'Grupo actualizado.' : 'Grupo creado.');
      })
      .catch((e) => setFormError(String(e.message || e)))
      .finally(() => setBusy(false));
  };

  const save = () => {
    if (vigente !== '0' && vigente !== '1') { setFormError(t('Seleccione una vigencia válida')); return; }
    if (editing && editing.Vigente !== vigente) {
      Modal.confirm({ title: t('Confirmar cambio de vigencia'), content: t(vigente === '0' ? 'El grupo quedará no vigente. Se conservarán sus relaciones e histórico.' : 'El grupo volverá a estar vigente.'), okText: t('Confirmar'), cancelText: t('Cancelar'), onOk: persistSave });
    } else persistSave();
  };
  // ---------- render ----------
  const columns = [
    {
      title: 'Id', dataIndex: 'Id', key: 'Id', width: 90,
      sorter: (a, b) => (parseInt(a.Id, 10) || 0) - (parseInt(b.Id, 10) || 0),
      defaultSortOrder: 'ascend',
    },
    // Un nombre largo no debe empujar las demás columnas fuera de la pantalla.
    {
      title: 'Nombre', dataIndex: 'Nombre', key: 'Nombre', ellipsis: true,
      render: (v) => <span title={v}>{v}</span>,
    },
    {
      title: 'Vigente', dataIndex: 'Vigente', key: 'Vigente', width: 110,
      render: (v) => (v === '1' ? <Tag color="green">{t('Vigente')}</Tag> : <Tag>{t('No vigente')}</Tag>),
    },
    {
      title: 'Acciones', key: 'acciones', width: 190,
      render: (text, row) => (
        <Space>
          <Button size="small" onClick={() => openEdit(row)}>Editar</Button>
        </Space>
      ),
    },
  ];

  return (
    <DefaultPage title="Grupos económicos" icon="apartment">
      <Card
        bordered
        title={t('Administración de grupos económicos')}
        extra={
          <Space>
            <Button onClick={load} disabled={loading || busy}>Refrescar</Button>
            <Button type="primary" onClick={openNew} disabled={loading || busy || !tableId}>
              Nuevo grupo
            </Button>
          </Space>
        }>
        {loadError ? <Alert type="error" message={loadError} style={{ marginBottom: 10 }} /> : null}
        <Table
          rowKey="Id"
          size="small"
          tableLayout="fixed"
          loading={loading || busy}
          dataSource={rows}
          columns={columns}
          locale={{ emptyText: 'El catálogo está vacío. Use «Nuevo grupo» para crear el primero.' }}
          pagination={{ pageSize: 10, hideOnSinglePage: true }}
        />
      </Card>

      <Modal
        visible={open}
        title={editing ? 'Editar grupo económico ' + editing.Id : 'Nuevo grupo económico'}
        okText="Guardar"
        cancelText="Cancelar"
        confirmLoading={busy}
        onOk={save}
        onCancel={() => setOpen(false)}
        maskClosable={false}>
        {formError ? <Alert type="error" message={formError} style={{ marginBottom: 10 }} /> : null}
        <div style={{ marginBottom: 10 }}>
          <label style={{ display: 'block', fontWeight: 500 }}>
            Nombre <span style={{ color: '#f5222d' }}>*</span>
          </label>
          {/* Sin maxLength a propósito: recortar en silencio guardaría un nombre
              distinto del que el usuario escribió. Se conserva lo capturado y se
              rechaza al guardar, diciendo por qué. */}
          <Input
            value={nombre}
            placeholder="Nombre del grupo económico"
            onChange={(e) => { setNombre(e.target.value); if (formError) setFormError(null); }}
          />
          <div style={{ textAlign: 'right', fontSize: 12, color: excedido ? '#f5222d' : '#999' }}>
            {largo} / {MAX_NOMBRE}{excedido ? ' — excede el máximo' : ''}
          </div>
        </div>
        <div>
          <label style={{ display: 'block', fontWeight: 500 }}>Vigente</label>
          <Select value={vigente} style={{ width: 160 }} onChange={setVigente}>
            <Select.Option value="1">Sí</Select.Option>
            <Select.Option value="0">No</Select.Option>
          </Select>
        </div>
        {editing ? (
          <div style={{ marginTop: 10, fontSize: 12, color: '#999' }}>
            El Id ({editing.Id}) no cambia al editar.
          </div>
        ) : null}
      </Modal>
    </DefaultPage>
  );
}
