/**
 * @name PolicyRenew
 * @description Vista para consultar pólizas próximas a renovación, seleccionar
 *              pólizas elegibles y administrar lotes de cotización y emisión.
 * @purpose Permitir la gestión masiva del proceso de renovación por aniversario.
 * @category RENOVACION
 * @version 1.4
 * @changed 2026-12-15 MSN-000025 rev.3: si la cadena cmdPolicyFilterLoteRenew responde ok:false (p. ej. tiempo de espera
 *          de la base), la búsqueda de pólizas y la exportación a Excel muestran su mensaje en lugar de una tabla vacía
 *          o «No existen registros para exportar».
 * @changed 2026-12-04 MSN-000322: «Eliminar del lote» en el detalle del lote quita las ofertas de renovación no emitidas
 *          (pendientes o con error) de las pólizas seleccionadas (cadena cmdRemoveRenewalOfferFromBatch); la póliza queda
 *          libre para renovarse de nuevo o emitirse manualmente como excepción. Las renovaciones emitidas no se eliminan.
 * @changed 2026-12-04 MSN-000323: una póliza cancelada no se renueva. «Generar lote» rechaza la selección que la incluye;
 *          el detalle del lote avisa cuántas pólizas canceladas tiene, las marca «Cancelada» y no deja seleccionarlas;
 *          «Cotizar» y «Renovar» las dejan fuera y dicen cuáles y por qué.
 * @changed 2026-11-17 AXX-9974: «Generar lote» valida la selección, crea y confirma el lote y recién entonces genera
 *          las renovaciones; cada oferta entra al lote apenas existe y los errores quedan en una ventana persistente.
 * @created 2026-09-23
 */
() => {
    const { useMemo } = React;
    const { Form, Select, DatePicker, Input, Row, Col, Card, Collapse, Button, Space, Table, Tabs,  Layout , InputNumber, Radio, Divider,Empty,Tag, Tooltip, 
           notification, Popover, Modal, Spin, Skeleton, Progress, Badge, Dropdown, Menu, Alert } = A;
    const { Panel} = Collapse;
    const { Option } = Select;
    const { TabPane } = Tabs;
    const { Content } = Layout;
    const SearchOutlined = ()=><span role='img' aria-label='undo' class='anticon anticon-undo'><svg viewBox='64 64 896 896' focusable='false' data-icon='undo' width='1em' height='1em' fill='currentColor' aria-hidden='true'><path d='M909.6 854.5L649.9 594.8C690.2 542.7 712 479 712 412c0-80.2-31.3-155.4-87.9-212.1-56.6-56.7-132-87.9-212.1-87.9s-155.5 31.3-212.1 87.9C143.2 256.5 112 331.8 112 412c0 80.1 31.3 155.5 87.9 212.1C256.5 680.8 331.8 712 412 712c67 0 130.6-21.8 182.7-62l259.7 259.6a8.2 8.2 0 0011.6 0l43.6-43.5a8.2 8.2 0 000-11.6zM570.4 570.4C528 612.7 471.8 636 412 636s-116-23.3-158.4-65.6C211.3 528 188 471.8 188 412s23.3-116.1 65.6-158.4C296 211.3 352.2 188 412 188s116.1 23.2 158.4 65.6S636 352.2 636 412s-23.3 116.1-65.6 158.4z'></path></svg></span>
    const FileAddOutlined = ()=><span role='img' aria-label='undo' class='anticon anticon-undo'><svg viewBox='64 64 896 896' focusable='false' data-icon='undo' width='1em' height='1em' fill='currentColor' aria-hidden='true'><path d='M400 317.7h73.9V656c0 4.4 3.6 8 8 8h60c4.4 0 8-3.6 8-8V317.7H624c6.7 0 10.4-7.7 6.3-12.9L518.3 163a8 8 0 00-12.6 0l-112 141.7c-4.1 5.3-.4 13 6.3 13zM878 626h-60c-4.4 0-8 3.6-8 8v154H214V634c0-4.4-3.6-8-8-8h-60c-4.4 0-8 3.6-8 8v198c0 17.7 14.3 32 32 32h684c17.7 0 32-14.3 32-32V634c0-4.4-3.6-8-8-8z'></path></svg></span>
    const ClearOutlined = ()=><span role='img' aria-label='undo' class='anticon anticon-undo'><svg viewBox='64 64 896 896' focusable='false' data-icon='undo' width='1em' height='1em' fill='currentColor' aria-hidden='true'><path d='M909.6 854.5L649.9 594.8C690.2 542.7 712 479 712 412c0-80.2-31.3-155.4-87.9-212.1-56.6-56.7-132-87.9-212.1-87.9s-155.5 31.3-212.1 87.9C143.2 256.5 112 331.8 112 412c0 80.1 31.3 155.5 87.9 212.1C256.5 680.8 331.8 712 412 712c67 0 130.6-21.8 182.7-62l259.7 259.6a8.2 8.2 0 0011.6 0l43.6-43.5a8.2 8.2 0 000-11.6zM570.4 570.4C528 612.7 471.8 636 412 636s-116-23.3-158.4-65.6C211.3 528 188 471.8 188 412s23.3-116.1 65.6-158.4C296 211.3 352.2 188 412 188s116.1 23.2 158.4 65.6S636 352.2 636 412s-23.3 116.1-65.6 158.4z'></path></svg></span>
    const SafetyCertificateOutlined = ()=><span role='img' aria-label='undo' class='anticon anticon-undo'><svg viewBox='64 64 896 896' focusable='false' data-icon='undo' width='1em' height='1em' fill='currentColor' aria-hidden='true'><path d='M400 317.7h73.9V656c0 4.4 3.6 8 8 8h60c4.4 0 8-3.6 8-8V317.7H624c6.7 0 10.4-7.7 6.3-12.9L518.3 163a8 8 0 00-12.6 0l-112 141.7c-4.1 5.3-.4 13 6.3 13zM878 626h-60c-4.4 0-8 3.6-8 8v154H214V634c0-4.4-3.6-8-8-8h-60c-4.4 0-8 3.6-8 8v198c0 17.7 14.3 32 32 32h684c17.7 0 32-14.3 32-32V634c0-4.4-3.6-8-8-8z'></path></svg></span>
    const ArrowLeftOutlined = ()=><span role='img' aria-label='undo' class='anticon anticon-undo'><svg viewBox='64 64 896 896' focusable='false' data-icon='undo' width='1em' height='1em' fill='currentColor' aria-hidden='true'><path d='M400 317.7h73.9V656c0 4.4 3.6 8 8 8h60c4.4 0 8-3.6 8-8V317.7H624c6.7 0 10.4-7.7 6.3-12.9L518.3 163a8 8 0 00-12.6 0l-112 141.7c-4.1 5.3-.4 13 6.3 13zM878 626h-60c-4.4 0-8 3.6-8 8v154H214V634c0-4.4-3.6-8-8-8h-60c-4.4 0-8 3.6-8 8v198c0 17.7 14.3 32 32 32h684c17.7 0 32-14.3 32-32V634c0-4.4-3.6-8-8-8z'></path></svg></span>
    const FileProtectOutlined = ()=><span role='img' aria-label='undo' class='anticon anticon-undo'><svg viewBox='64 64 896 896' focusable='false' data-icon='undo' width='1em' height='1em' fill='currentColor' aria-hidden='true'><path d='M909.6 854.5L649.9 594.8C690.2 542.7 712 479 712 412c0-80.2-31.3-155.4-87.9-212.1-56.6-56.7-132-87.9-212.1-87.9s-155.5 31.3-212.1 87.9C143.2 256.5 112 331.8 112 412c0 80.1 31.3 155.5 87.9 212.1C256.5 680.8 331.8 712 412 712c67 0 130.6-21.8 182.7-62l259.7 259.6a8.2 8.2 0 0011.6 0l43.6-43.5a8.2 8.2 0 000-11.6zM570.4 570.4C528 612.7 471.8 636 412 636s-116-23.3-158.4-65.6C211.3 528 188 471.8 188 412s23.3-116.1 65.6-158.4C296 211.3 352.2 188 412 188s116.1 23.2 158.4 65.6S636 352.2 636 412s-23.3 116.1-65.6 158.4z'></path></svg></span>
    const SolutionOutlined = ()=><span role='img' aria-label='undo' class='anticon anticon-undo'><svg viewBox='64 64 896 896' focusable='false' data-icon='undo' width='1em' height='1em' fill='currentColor' aria-hidden='true'><path d='M400 317.7h73.9V656c0 4.4 3.6 8 8 8h60c4.4 0 8-3.6 8-8V317.7H624c6.7 0 10.4-7.7 6.3-12.9L518.3 163a8 8 0 00-12.6 0l-112 141.7c-4.1 5.3-.4 13 6.3 13zM878 626h-60c-4.4 0-8 3.6-8 8v154H214V634c0-4.4-3.6-8-8-8h-60c-4.4 0-8 3.6-8 8v198c0 17.7 14.3 32 32 32h684c17.7 0 32-14.3 32-32V634c0-4.4-3.6-8-8-8z'></path></svg></span>
    const FileSearchOutlined = ()=><span role='img' aria-label='undo' class='anticon anticon-undo'><svg viewBox='64 64 896 896' focusable='false' data-icon='undo' width='1em' height='1em' fill='currentColor' aria-hidden='true'><path d='M400 317.7h73.9V656c0 4.4 3.6 8 8 8h60c4.4 0 8-3.6 8-8V317.7H624c6.7 0 10.4-7.7 6.3-12.9L518.3 163a8 8 0 00-12.6 0l-112 141.7c-4.1 5.3-.4 13 6.3 13zM878 626h-60c-4.4 0-8 3.6-8 8v154H214V634c0-4.4-3.6-8-8-8h-60c-4.4 0-8 3.6-8 8v198c0 17.7 14.3 32 32 32h684c17.7 0 32-14.3 32-32V634c0-4.4-3.6-8-8-8z'></path></svg></span>
    const ReloadOutlined = ()=><span role='img' aria-label='undo' class='anticon anticon-undo'><svg viewBox='64 64 896 896' focusable='false' data-icon='undo' width='1em' height='1em' fill='currentColor' aria-hidden='true'><path d='M909.1 209.3l-56.4 44.1C775.8 155.1 656.2 92 521.9 92 290 92 102.3 279.5 102 511.5 101.7 743.7 289.8 932 521.9 932c181.3 0 335.8-115 394.6-276.1 1.5-4.2-.7-8.9-4.9-10.3l-56.7-19.5a8 8 0 00-10.1 4.8c-1.8 5-3.8 10-5.9 14.9-17.3 41-42.1 77.8-73.7 109.4A344.77 344.77 0 01655.9 829c-42.3 17.9-87.4 27-133.8 27-46.5 0-91.5-9.1-133.8-27A341.5 341.5 0 01279 755.2a342.16 342.16 0 01-73.7-109.4c-17.9-42.4-27-87.4-27-133.9s9.1-91.5 27-133.9c17.3-41 42.1-77.8 73.7-109.4 31.6-31.6 68.4-56.4 109.3-73.8 42.3-17.9 87.4-27 133.8-27 46.5 0 91.5 9.1 133.8 27a341.5 341.5 0 01109.3 73.8c9.9 9.9 19.2 20.4 27.8 31.4l-60.2 47a8 8 0 003 14.1l175.6 43c5 1.2 9.9-2.6 9.9-7.7l.8-180.9c-.1-6.6-7.8-10.3-13-6.2z'></path></svg></span>
    const CaretRightOutlined = ()=><span role='img' aria-label='undo' class='anticon anticon-undo'><svg viewBox='0 0 1024 1024' focusable='false' data-icon='caret-right' width='1em' height='1em' fill='currentColor' aria-hidden='true'><path d='M715.8 493.5L335 165.1c-14.2-12.2-35-1.2-35 18.5v656.8c0 19.7 20.8 30.7 35 18.5l380.8-328.4c10.9-9.4 10.9-27.6 0-37z'></path></svg></span>
    const EyeOutlined = () => <span role="img" aria-label="eye" className="anticon anticon-eye"><svg viewBox="64 64 896 896" focusable="false" data-icon="eye" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M942.2 486.2C847.4 286.5 704.1 186 512 186S176.6 286.5 81.8 486.2a60.7 60.7 0 000 51.6C176.6 737.5 319.9 838 512 838s335.4-100.5 430.2-300.2a60.7 60.7 0 000-51.6zM512 726c-119.4 0-227.2-65.6-305.3-177C284.8 437.6 392.6 372 512 372s227.2 65.6 305.3 177C739.2 660.4 631.4 726 512 726z"></path><path d="M512 422c-69 0-125 56-125 125s56 125 125 125 125-56 125-125-56-125-125-125z"></path></svg></span>;
    const DeleteOutlined = () => <span role="img" aria-label="delete" className="anticon anticon-delete"><svg viewBox="64 64 896 896" focusable="false" data-icon="delete" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M360 184h304v64H360z"></path><path d="M880 184H144c-17.7 0-32 14.3-32 32v32c0 4.4 3.6 8 8 8h72l32 640c0 35.3 28.7 64 64 64h320c35.3 0 64-28.7 64-64l32-640h72c4.4 0 8-3.6 8-8v-32c0-17.7-14.3-32-32-32zM400 816h-64V384h64v432zm144 0h-64V384h64v432zm144 0h-64V384h64v432z"></path></svg></span>;
    const PlusOutlined = () => <span role="img" aria-label="plus" className="anticon anticon-plus"><svg viewBox="64 64 896 896" focusable="false" data-icon="plus" width="1em" height="1em" fill="currentColor" aria-hidden="true"><path d="M482 152h60c4.4 0 8 3.6 8 8v312h312c4.4 0 8 3.6 8 8v60c0 4.4-3.6 8-8 8H550v312c0 4.4-3.6 8-8 8h-60c-4.4 0-8-3.6-8-8V550H160c-4.4 0-8-3.6-8-8v-60c0-4.4 3.6-8 8-8h312V160c0-4.4 3.6-8 8-8z"></path></svg></span>;
    const CalculatorOutlined = () => (
      <span role="img" aria-label="calculator" className="anticon anticon-calculator">
        <svg viewBox="64 64 896 896" focusable="false" data-icon="calculator" width="1em" height="1em" fill="currentColor" aria-hidden="true">
          <path d="M744 64H280c-35.3 0-64 28.7-64 64v768c0 35.3 28.7 64 64 64h464c35.3 0 64-28.7 64-64V128c0-35.3-28.7-64-64-64zm0 832H280V128h464v768z"></path>
          <path d="M328 176h368v128H328zM336 368h80v80h-80zm136 0h80v80h-80zm136 0h80v80h-80zM336 504h80v80h-80zm136 0h80v80h-80zm136 0h80v80h-80zM336 640h80v80h-80zm136 0h80v80h-80zm136 0h80v216h-80zM336 776h216v80H336z"></path>
        </svg>
      </span>
    );

    const MoreOutlined = () => (
      <span role="img" aria-label="more" className="anticon anticon-more">
        <svg viewBox="64 64 896 896" focusable="false" width="1em" height="1em" fill="currentColor">
          <path d="M456 512a56 56 0 10112 0 56 56 0 10-112 0zm0-224a56 56 0 10112 0 56 56 0 10-112 0zm0 448a56 56 0 10112 0 56 56 0 10-112 0z"></path>
        </svg>
      </span>
    );
    const BackIcon = () => (
      <span role="img" aria-label="arrow-left" className="anticon anticon-arrow-left">
        <svg viewBox="64 64 896 896" focusable="false" data-icon="arrow-left" width="1em" height="1em" fill="currentColor" aria-hidden="true">
          <path d="M869 491H291.3l219.5-219.5c3.1-3.1 3.1-8.2 0-11.3l-45.3-45.3a8 8 0 00-11.3 0L156.7 507.4a8 8 0 000 11.3l297.5 297.5a8 8 0 0011.3 0l45.3-45.3c3.1-3.1 3.1-8.2 0-11.3L291.3 533H869c4.4 0 8-3.6 8-8v-26c0-4.4-3.6-8-8-8z"></path>
        </svg>
      </span>
    );

    const NextIcon = () => (
      <span role="img" aria-label="arrow-right" className="anticon anticon-arrow-right">
        <svg viewBox="64 64 896 896" focusable="false" data-icon="arrow-right" width="1em" height="1em" fill="currentColor" aria-hidden="true">
          <path d="M869 506.7L571.5 209.2a8 8 0 00-11.3 0l-45.3 45.3a8 8 0 000 11.3L734.4 485H156c-4.4 0-8 3.6-8 8v26c0 4.4 3.6 8 8 8h578.4L514.9 747.2a8 8 0 000 11.3l45.3 45.3a8 8 0 0011.3 0L869 506.7a8 8 0 000-11.3z"></path>
        </svg>
      </span>
    );

    const ArrowDown = () => (
      <span role="img" aria-label="down" className="anticon anticon-down">
        <svg viewBox="64 64 896 896" focusable="false" data-icon="down" width="1em" height="1em" fill="currentColor" aria-hidden="true">
          <path d="M884 256h-75c-5.1 0-9.9 2.5-12.9 6.7L512 652 228.9 262.7a16 16 0 00-12.9-6.7H140c-6.5 0-10.3 7.4-6.5 12.7l364 496.9a16 16 0 0025.8 0l364-496.9c3.8-5.3 0-12.7-6.5-12.7z"></path>
        </svg>
      </span>
    );

    const WarningIcon = () => (
      <span role="img" aria-label="exclamation-circle" className="anticon anticon-exclamation-circle">
        <svg viewBox="64 64 896 896" focusable="false" data-icon="exclamation-circle" width="1em" height="1em" fill="currentColor" aria-hidden="true">
          <path d="M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm0 820c-205.4 0-372-166.6-372-372S306.6 140 512 140s372 166.6 372 372-166.6 372-372 372zm-32-232h64v64h-64zm0-384h64v256h-64z"></path>
        </svg>
      </span>
    );

    const renderDate = (value) => {
        const raw = String(value || '').trim();
        if (!raw) return ' - ';

        // Policy dates are stored in UTC. Values without an explicit zone
        // must be marked as UTC before converting them to browser local time.
        const utcValue = /z$/i.test(raw) || /[+-]\d{2}:?\d{2}$/.test(raw)
            ? raw
            : `${raw}Z`;
        const date = new Date(utcValue);

        if (Number.isNaN(date.getTime())) return raw;

        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    }

    // MSN-000323: a policy whose cancellation was executed is inactive with an inactivation date; it is never renewed.
    const isCancelledPolicy = (policy) => {
        if (!policy) return false;
        const active = policy.active;
        const isActive = active === true || active === 1 || String(active).toLowerCase() === 'true' || String(active) === '1';
        return !isActive && policy.inactiveDate !== null && policy.inactiveDate !== undefined && String(policy.inactiveDate).trim() !== '';
    }

    const cancelledPolicyLine = (policy) =>
        `La renovación no puede realizarse: la póliza ${policy.code || policy.id} se encuentra cancelada desde el ${renderDate(policy.inactiveDate)}.`;

    const loadCancelledPolicies = (policyIds) => {
        const ids = (policyIds || []).map(id => Number(id)).filter((id, index, values) => id > 0 && values.indexOf(id) === index);
        if (!ids.length) {
            return Promise.resolve([]);
        }

        return exe('LoadEntities', {
            entity: 'LifePolicy',
            fields: 'id,code,active,inactiveDate',
            filter: 'id in (' + ids.join(',') + ')',
            noTracking: true
        }).then(response => {
            if (!response || response.ok === false) {
                throw new Error(response && response.msg ? response.msg : 'No fue posible validar si las pólizas están canceladas.');
            }
            return (Array.isArray(response.outData) ? response.outData : []).filter(isCancelledPolicy);
        });
    }

    //uso de scroll estático
    useEffect(() => {
      const style = document.createElement("style");
      style.innerHTML = `
        /* Fuerza que el scrollbar horizontal siempre esté reservado */
        .renovacion-shell .ant-table-body {
          overflow: auto !important;
          height: clamp(160px, calc(100dvh - 570px), 520px) !important;
          max-height: clamp(160px, calc(100dvh - 570px), 520px) !important;
          scrollbar-gutter: stable;
          scrollbar-color: #b7b7b7 #f5f5f5;
        }

        .renovacion-shell .ant-table-body::-webkit-scrollbar {
          width: 12px;
          height: 12px;
        }

        .renovacion-shell .ant-table-body::-webkit-scrollbar-thumb {
          background: #b7b7b7;
          border-radius: 6px;
        }

        .renovacion-shell .ant-table-body::-webkit-scrollbar-track {
          background: #f5f5f5;
        }

        @media (max-height: 900px) {
          .renovacion-shell .ant-table-body {
            height: clamp(120px, calc(100dvh - 500px), 260px) !important;
            max-height: clamp(120px, calc(100dvh - 500px), 260px) !important;
            overflow-y: scroll !important;
            scrollbar-gutter: stable;
          }

          .renovacion-tab-content:has(.renovacion-filter-collapse .ant-collapse-content-hidden) .ant-table-body {
            height: clamp(140px, calc(100dvh - 300px), 360px) !important;
            max-height: clamp(140px, calc(100dvh - 300px), 360px) !important;
          }
        }

        .renovacion-warning-button {
          background-color: #fa8c16 !important;
          border-color: #fa8c16 !important;
        }

        .renovacion-warning-button:hover,
        .renovacion-warning-button:focus {
          background-color: #ffa940 !important;
          border-color: #ffa940 !important;
        }

        .renovacion-warning-button:active {
          background-color: #d46b08 !important;
          border-color: #d46b08 !important;
        }

        .policy-renew-notification .ant-notification-notice-description {
          display: block !important;
          margin-top: 4px !important;
          color: #595959 !important;
          line-height: 1.45 !important;
          white-space: normal !important;
        }

        .policy-renew-action-group {
          display: inline-flex;
          vertical-align: middle;
          margin-right: 12px;
          border: 1px solid #d9d9d9;
          border-radius: 2px;
          box-shadow: none;
          overflow: hidden;
        }

        .policy-renew-action-group > .ant-btn,
        .policy-renew-action-group .ant-dropdown-button > .ant-btn {
          height: 36px;
          border: 0;
          border-right: 1px solid #d9d9d9;
          border-radius: 0;
          background: #fff;
          color: #262626;
          box-shadow: none;
        }

        .policy-renew-action-group > .ant-btn:last-child,
        .policy-renew-action-group .ant-dropdown-button > .ant-btn:last-child {
          border-right: 0;
        }

        .policy-renew-action-group > .ant-btn:hover,
        .policy-renew-action-group .ant-dropdown-button > .ant-btn:hover {
          color: #1677ff;
          background: #f5faff;
          box-shadow: inset 0 0 0 1px #1677ff;
          position: relative;
          z-index: 1;
        }

        .policy-renew-action-group .policy-renew-quote-button,
        .policy-renew-action-group .policy-renew-quote-button:hover,
        .policy-renew-action-group .policy-renew-quote-button:focus {
          border-right-color: #389e0d;
          background: #389e0d;
          color: #fff;
        }

        .policy-renew-action-group .policy-renew-quote-button:hover,
        .policy-renew-action-group .policy-renew-quote-button:focus {
          background: #237804;
          box-shadow: inset 0 0 0 1px #135200;
        }

        .policy-renew-action-group .policy-renew-button,
        .policy-renew-action-group .policy-renew-button:hover,
        .policy-renew-action-group .policy-renew-button:focus {
          background: #1677ff;
          border-right-color: #0958d9;
          color: #fff;
        }

        .renovacion-shell .policy-renew-generate-button,
        .renovacion-shell .policy-renew-generate-button:hover,
        .renovacion-shell .policy-renew-generate-button:focus {
          background: #315f8f;
          border-color: #264d75;
          color: #fff;
        }

        .renovacion-shell .policy-renew-generate-button:active {
          background: #264d75;
          border-color: #1f4163;
          color: #fff;
        }

        .renovacion-shell .policy-renew-export-button,
        .renovacion-shell .policy-renew-export-button:hover,
        .renovacion-shell .policy-renew-export-button:focus {
          background: #60b13d;
          border-color: #4f9336;
          color: #fff;
        }

        .renovacion-shell .policy-renew-export-button:active {
          background: #4f9336;
          border-color: #3f762b;
          color: #fff;
        }

        /* Keep quote and renewal actions as regular rounded Ant Design buttons. */
        .renovacion-shell .policy-renew-action-group {
          border: 0;
          overflow: visible;
          gap: 8px;
        }

        .renovacion-shell .policy-renew-action-group > .ant-btn,
        .renovacion-shell .policy-renew-action-group .ant-dropdown-button > .ant-btn,
        .renovacion-shell .policy-renew-action-group .policy-renew-quote-button,
        .renovacion-shell .policy-renew-action-group .policy-renew-button {
          border-radius: 6px !important;
          border-right: 1px solid currentColor;
        }

        .renovacion-shell .policy-renew-errors-button,
        .renovacion-shell .policy-renew-errors-button:hover,
        .renovacion-shell .policy-renew-errors-button:focus {
          background: #ff4d4f !important;
          border: 1px solid #ff4d4f !important;
          border-radius: 6px !important;
          color: #fff !important;
          box-shadow: none !important;
        }

        .renovacion-shell .policy-renew-errors-button:hover,
        .renovacion-shell .policy-renew-errors-button:focus {
          background: #d9363e !important;
          border-color: #d9363e !important;
        }

        .renovacion-shell .policy-renew-errors-button:active {
          background: #a8071a !important;
          border-color: #a8071a !important;
        }

        .renovacion-shell .policy-renew-remove-button,
        .renovacion-shell .policy-renew-remove-button:focus {
          background: #fff !important;
          border: 1px solid #ff4d4f !important;
          border-radius: 6px !important;
          color: #cf1322 !important;
          box-shadow: none !important;
        }

        .renovacion-shell .policy-renew-remove-button:hover {
          background: #fff1f0 !important;
          border-color: #cf1322 !important;
          color: #a8071a !important;
        }

        .renovacion-shell .policy-renew-remove-button[disabled] {
          background: #f5f5f5 !important;
          border-color: #d9d9d9 !important;
          color: rgba(0, 0, 0, 0.25) !important;
        }

        .renovacion-view .ant-checkbox-inner {
          border-color: #5b6573;
        }

        .renovacion-view .ant-checkbox:hover .ant-checkbox-inner {
          border-color: #1f2937;
        }

        /* Shared visual standard for tabs, toolbars and renewal grids. */
        .renovacion-shell .renovacion-card {
          border: 1px solid #cbd1d8;
          border-radius: 6px;
          background: #fff;
        }

        .renovacion-shell .ant-tabs-card > .ant-tabs-nav .ant-tabs-tab {
          border: 1px solid #cbd1d8;
          border-bottom-color: #cbd1d8;
          background: #fff;
        }

        .renovacion-shell .ant-tabs-card > .ant-tabs-nav .ant-tabs-tab-active {
          border-bottom-color: #fff;
          color: #1677ff;
        }

        .renovacion-shell .ant-tabs-content-holder {
          border: 1px solid #cbd1d8;
          border-top: 0;
          border-radius: 0 0 6px 6px;
        }

        .renovacion-shell .renovacion-toolbar {
          background: transparent !important;
          border: 1px solid #e6ebf2;
          border-radius: 6px;
          padding: 10px 12px !important;
        }

        .renovacion-shell .renovacion-toolbar .ant-btn:not(.ant-btn-primary) {
          border-color: #8f9aa7;
        }

        .renovacion-shell .renovacion-toolbar .ant-btn:disabled {
          border-color: #6f7b88 !important;
          opacity: 1;
        }

        .renovacion-shell .ant-table-container {
          border: 1px solid #cbd1d8;
        }

        .renovacion-shell .ant-table-thead > tr > th {
          background: #eef0f3 !important;
          border-right: 1px solid #cbd1d8 !important;
          border-bottom: 1px solid #cbd1d8 !important;
        }

        .renovacion-shell .ant-table-tbody > tr > td {
          border-right: 0 !important;
          border-bottom: 1px solid #cbd1d8 !important;
        }

        .renovacion-shell .ant-table-tbody > tr:hover > td {
          background: #b7d7ff !important;
        }

        .renovacion-shell .ant-table-tbody > tr.ant-table-row-selected > td {
          background: #86b4ff !important;
        }

        .renovacion-shell .ant-table-tbody > tr.ant-table-row-selected:hover > td {
          background: #86b4ff !important;
        }

        .renovacion-shell {
          height: 100dvh;
          width: 100%;
          min-height: 0;
          overflow: hidden;
          padding: 4px 8px 8px;
          box-sizing: border-box;
        }

        .renovacion-shell .renovacion-layout {
          height: 100%;
          min-height: 0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          background: transparent;
        }

        .renovacion-shell .ant-layout-content {
          height: 100%;
          min-height: 0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .renovacion-shell .renovacion-card {
          height: 100%;
          min-height: 0;
          display: flex;
          flex-direction: column;
        }

        .renovacion-shell .renovacion-card > .ant-card-body {
          flex: 1 1 auto;
          min-height: 0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          padding: 0;
        }

        .renovacion-shell .ant-tabs {
          flex: 1 1 auto;
          min-height: 0;
          display: flex;
          flex-direction: column;
        }

        .renovacion-shell .ant-tabs-content-holder,
        .renovacion-shell .ant-tabs-content,
        .renovacion-shell .ant-tabs-tabpane {
          min-height: 0;
        }

        .renovacion-shell .ant-tabs-content-holder,
        .renovacion-shell .ant-tabs-content {
          flex: 1 1 auto;
          height: 100%;
        }

        .renovacion-shell .ant-tabs-tabpane {
          height: 100%;
          overflow: hidden;
          min-height: 0;
        }

        .renovacion-shell .ant-tabs-tabpane:not(.ant-tabs-tabpane-hidden) {
          display: flex;
          flex-direction: column;
        }

        .renovacion-shell .ant-tabs-tabpane-hidden {
          display: none !important;
        }

        .renovacion-shell .ant-tabs-tabpane:not(.ant-tabs-tabpane-hidden) > div {
          flex: 1 1 auto;
          min-height: 0;
          height: 100%;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .renovacion-shell .ant-table-wrapper,
        .renovacion-shell .ant-table-container,
        .renovacion-shell .ant-table-content {
          min-height: 0;
        }

        .renovacion-shell .ant-table-wrapper {
          max-height: 100%;
          overflow: hidden;
        }

        .renovacion-shell .ant-table-container {
          min-width: 0;
        }

        .renovacion-tab-content {
          flex: 1 1 auto;
          min-height: 0;
          height: 100%;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .renovacion-tab-content > div[style*="margin-top"] {
          flex: 1 1 auto;
          min-height: 0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .renovacion-tab-content > .renovacion-view {
          flex: 1 1 auto;
          min-height: 0;
          overflow: hidden;
        }

        /* Give the grid the space released when the filters are collapsed. */
        .renovacion-tab-content:has(.renovacion-filter-collapse .ant-collapse-content-hidden) .ant-table-body {
          height: clamp(220px, calc(100dvh - 370px), 680px) !important;
          max-height: clamp(220px, calc(100dvh - 370px), 680px) !important;
        }

        .renovacion-batch-content > div {
          flex: 1 1 auto;
          min-height: 0;
          display: flex;
          flex-direction: column;
          margin-top: 0 !important;
        }

        .renovacion-batch-table {
          flex: 0 1 auto;
          min-height: 0;
          overflow: hidden;
        }

        .renovacion-batch-table .ant-table-wrapper,
        .renovacion-batch-table .ant-spin-nested-loading,
        .renovacion-batch-table .ant-spin-container,
        .renovacion-batch-table .ant-table {
          height: 100%;
          min-height: 0;
        }

        .renovacion-batch-table .ant-table-container {
          height: 100%;
          min-height: 0;
          display: flex;
          flex-direction: column;
        }

        .renovacion-batch-table .ant-table-body {
          flex: 0 1 auto;
          height: clamp(260px, calc(100dvh - 350px), 560px) !important;
          max-height: clamp(260px, calc(100dvh - 350px), 560px) !important;
          overflow-y: auto !important;
        }

        .renovacion-batch-table .ant-table-wrapper {
          height: auto !important;
          max-height: none !important;
          overflow: visible !important;
        }

        .renovacion-batch-table .ant-spin-nested-loading,
        .renovacion-batch-table .ant-spin-container {
          height: auto !important;
          max-height: none !important;
          overflow: visible !important;
        }

        .renovacion-batch-table .ant-table {
          height: auto !important;
        }

        .renovacion-batch-table .ant-pagination {
          margin-bottom: 8px;
        }

        .renovacion-detail-table {
          flex: 1 1 auto;
          min-height: 0;
          overflow: hidden;
        }

        .renovacion-detail-table .ant-table-body {
          height: clamp(260px, calc(100dvh - 350px), 560px) !important;
          max-height: clamp(260px, calc(100dvh - 350px), 560px) !important;
          overflow-y: auto !important;
        }

        .renovacion-detail-table .ant-pagination {
          margin-bottom: 8px;
        }

        .renovacion-filter-collapse {
          margin: 0 !important;
        }

        .renovacion-filter-collapse .ant-collapse-item {
          border: 0 !important;
        }

        .renovacion-filter-collapse .ant-collapse-header {
          padding: 6px 16px !important;
          min-height: 32px;
          align-items: center !important;
        }

        .renovacion-filter-collapse .ant-collapse-content-box {
          padding: 2px 16px 0 !important;
        }

        .renovacion-filter-card .ant-card-body {
          padding: 0 !important;
        }

        .renovacion-filter-form .ant-form-item {
          margin-bottom: 6px;
        }

        .renovacion-filter-form .ant-form-item-label {
          padding: 0 0 2px !important;
        }
        
        .fila-no-renovar td {
          color: red;
          text-decoration: line-through;
        }

        .fila-en-proceso-renovacion td {
          background-color: #fff7e6 !important;
          color: #ad4e00;
        }
        
      `;
      document.head.appendChild(style);
      return () => document.head.removeChild(style);
    }, []);

    // Keep the page fixed while allowing the renewal grids to scroll internally.
    useEffect(() => {
      const shell = document.querySelector('.renovacion-shell');
      const layoutContent = shell
        ? shell.closest('.ant-layout-content')
        : document.querySelector('.ant-layout-content');
      const layoutRoot = layoutContent
        ? layoutContent.closest('.ant-layout')
        : document.querySelector('.ant-layout');
      const previousBodyOverflow = document.body.style.overflow;
      const previousHtmlOverflow = document.documentElement.style.overflow;
      const previousContentOverflow = layoutContent ? layoutContent.style.overflow : '';
      const previousRootOverflow = layoutRoot ? layoutRoot.style.overflow : '';

      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      if (layoutContent) layoutContent.style.overflow = 'hidden';
      if (layoutRoot) layoutRoot.style.overflow = 'hidden';

      return () => {
        document.body.style.overflow = previousBodyOverflow;
        document.documentElement.style.overflow = previousHtmlOverflow;
        if (layoutContent) layoutContent.style.overflow = previousContentOverflow;
        if (layoutRoot) layoutRoot.style.overflow = previousRootOverflow;
      };
    }, []);
    
    const FilterSection = ({ form}) => {
        //const [form] = Form.useForm();
        const ramo = Form.useWatch('ramo', form);
        const [ramos,setRamos] = useState([]);
        const [productos,setProductos] = useState([]);
        const [productosList,setProductosList] = useState([]);
        const [sucursales, setSucursales] = useState([]);
        const [loadingPolicy, setLoadingPolicy ] = useState(false);
        const [polizas, setPolizas] = useState([]);
        const [ filterType, setFilterType ] = useState(0);
        let timeout;

        const gridConfig = {
            xs: 24, // 1 columna en móviles
            sm: 12, // 2 columnas en tablets pequeñas
            md: 8,  // 3 columnas en tablets/laptops
            lg: 8,  // 4 columnas en desktops
            xl: 8,
        };

        useEffect(() => {
            loadCatalogs();
        }, []);

        useEffect(() => {
            if (!ramo) { 
                form.setFieldsValue({plan: undefined}); 
                setProductos((productosList || []).map(item => ({value: item.value, label: item.label})));
            }
        }, [ramo]);


        const loadCatalogs = () => {
            exe("RepoLob",{ operation: "GET"})
                .then(({ outData: result}) => {
                    const listRamos = result.map(item => ({value: item.code, label: item.name}));
                    setRamos(listRamos);
                })            
            exe("DoQuery",{ sql: 'SELECT [code],[name],[lobCode] FROM Product'})
                .then(GetProducts => {
                    const result = GetProducts.outData || [];
                    const resProduct = result.map(item => ({value: item.code, label: item.name, lob: item.lobCode}))
                    setProductosList(resProduct);
                    setProductos(resProduct.map(item => ({value: item.value, label: item.label})));
                })
            exe("RepoBranch",{ operation: "GET"})
                .then(({ outData: result}) => {
                    const sucursales = result.map(item => ({value: item.code, label: item.name}));
                    setSucursales(sucursales);
            })    
        }

        const handleLobChange = (value) =>{
            form.setFieldsValue({ramo:value, plan: undefined});
            if(value){
                setProductos((productosList || [])
                    .filter(item => item.lob === value)
                    .map(item => ({value: item.value, label: item.label})))
            }
        }

        const FetchPolicyValues =( newValue, callback )=>{
            if (timeout) {
                clearTimeout(timeout);
                timeout = null;
            }
            currentValue = newValue;
            const filterPolizas =()=>{
                const searchValue = String(newValue || '').trim();
                const numericValue = Number(searchValue);
                const filter = filterType == 0
                    ? `pol.[code] like N'%${escapeSqlString(searchValue)}%'`
                    : (Number.isInteger(numericValue) && numericValue > 0
                        ? `pol.[id] = ${numericValue}`
                        : '1 = 0');
                const orderBy = filterType == 0 ? 'code' : 'id';
                setLoadingPolicy(true);
                exe('DoQuery', {
                    sql: `SELECT TOP 25 pol.[id],pol.[code],pol.[start],pol.[end]
                        FROM LifePolicy pol
                        WHERE pol.activeDate is not null AND ${ filter }
                        ORDER BY pol.[${orderBy}];`})
                .then( GetPolicy => {
                    const policyOptions = (Array.isArray(GetPolicy.outData) ? GetPolicy.outData : []).map(item => {
                        const policyId = Number(item && item.id || 0);
                        const policyCode = String(item && item.code || '').trim();
                        const validity = `${formatPolicyDate(item && item.start)} - ${formatPolicyDate(item && item.end)}`;

                        return {
                            value: policyId,
                            label: (
                                <div style={{ lineHeight: 1.25 }}>
                                    <div>{policyCode || policyId}</div>
                                    <div style={{ color: '#8c8c8c', fontSize: 11 }}>{validity} | #{policyId}</div>
                                </div>
                            ),
                            policyCode: policyCode
                        };
                    }).filter(item => item.value > 0);
                    setPolizas(policyOptions);
                }).catch( error => message.error(error))
                .finally(()=> {
                    setLoadingPolicy(false)
                    if(typeof callback ==='function')
                        callback();
                })
            }
            timeout = setTimeout(filterPolizas, 400);
          }

        const formatPolicyDate = (value) => {
            const raw = String(value || '').trim();
            if (!raw) return '-';

            const datePart = raw.match(/^\d{4}-\d{2}-\d{2}/);
            if (datePart) {
                const parts = datePart[0].split('-');
             return `${parts[2]}-${parts[1]}-${parts[0]}`;
            }

             const date = new Date(raw);
             if (Number.isNaN(date.getTime())) return raw;

             return `${String(date.getDate()).padStart(2, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${date.getFullYear()}`;
         }

        const escapeSqlString = (value) => String(value || '').replace(/'/g, "''");
         


        return (
            <Collapse className="renovacion-filter-collapse" defaultActiveKey={['1']} ghost>
            <Panel header="Filtros" key="1" style={{ fontWeight: 600 }}>
                <Card className="renovacion-filter-card" size="small" bordered={false} bodyStyle={{ padding: 0 }}>
                <Form
                    form={form}
                    name="advanced_search"
                    initialValues={{ estadoRenovacion: 'SIN_ACCION' }}
                    className="renovacion-filter-form ant-advanced-search-form"
                    //onFinish={handleFinish}
                    layout="vertical" // Layout vertical funciona mejor en responsivo
                >
                    <Row gutter={[16, 0]}> {/* Gutter horizontal 16px, vertical 0 */}
                    <Col {...gridConfig}>
                        <Form.Item name="ramo" label="Ramo">
                            <Select
                                    //value={ramoValue}
                                    placeholder="Seleccione"
                                    onChange={handleLobChange}
                                    optionFilterProp='label'
                                    showSearch
                                    allowClear
                                    options={ramos}
                            />
                        </Form.Item>
                    </Col>
                    <Col {...gridConfig}>
                        <Form.Item name="plan" label="Producto">
                            <Select
                                    //value={productoValue}
                                    placeholder="Seleccione"
                                    optionFilterProp='label'
                                    showSearch
                                    allowClear
                                    options={productos}
                            />
                        </Form.Item>
                    </Col>
                    <Col {...gridConfig}>
                        <Form.Item name="sucursal" label="Sucursal">
                            <Select
                                    //value={sucur}
                                    placeholder="Seleccione"
                                    optionFilterProp='label'
                                    showSearch
                                    allowClear
                                    options={sucursales}
                            />
                        </Form.Item>
                    </Col>

                    <Col {...gridConfig}>
                        <Form.Item name="venceDesde" label="Vence Desde">
                            <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                        </Form.Item>
                    </Col>
                    <Col {...gridConfig}>
                        <Form.Item name="venceHasta" label="Vence Hasta">
                            <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                        </Form.Item>
                    </Col>
                    <Col {...gridConfig}>
                        <Form.Item name="venceEn" label="Vence en">
                            <InputNumber
                                min={0}
                                precision={0}  
                                controls={false}
                                placeholder="0"
                                style={{ width: '100%' }}
                            />
                        </Form.Item>
                    </Col>

                    <Col {...gridConfig}>
                        <Form.Item name="tipoPoliza" label="Tipo de Póliza">
                            <Select placeholder="Seleccione" allowClear >
                                <Option value="I">Póliza individual</Option>
                                <Option value="G">Poliza de grupo</Option>
                                <Option value="C">Certificado</Option>
                            </Select>
                        </Form.Item>
                    </Col>
                    <Col {...gridConfig}>
                        <Form.Item name="noPoliza" label="No. de Póliza">
                            <Select
                                allowClear
                                showSearch
                                placeHolder={ t('Type policy to search')}
                                style={{ width: '100%' }}
                                //value={ form.doc }
                                //onChange={ handleSelect }
                                notFoundContent={ <Empty />}
                                loading={ loadingPolicy }
                                defaultActiveFirstOption={ false }
                                onSearch={ FetchPolicyValues }
                                options={ polizas }
                                optionLabelProp="policyCode"
                                filterOption={ false }
                                dropdownRender={ menu =>(<>
                                    { menu }
                                    <Divider />
                                    <Radio.Group onChange={ e => setFilterType(e.target.value)} value={ filterType } style={{ paddingLeft: 10 }}>
                                        <Radio value={ 0 }> Codigo </Radio>
                                        <Radio value={ 1 }> Id</Radio>                  
                                    </Radio.Group>
                                </>
                                )}
                            />
                        </Form.Item>
                    </Col>
                    <Col {...gridConfig}>
                        <Form.Item name="estadoRenovacion" label="Estado de Renovación">
                            <Select placeholder="Mostrar">
                                <Option value="SIN_ACCION">Sin Acción</Option>
                                <Option value="EN_PROGRESO">En Progreso</Option>
                                <Option value="RENOVADA">Renovada</Option>
                            </Select>
                        </Form.Item>
                    </Col>
                    </Row>
                </Form>
                </Card>
            </Panel>
            </Collapse>
        );
    }

    const ActionToolbar = ({ loading, onSearch, onGenerate, onClear, onExport, exportLoading, searchTotal = 0, tiempoEjecucion = '0 milisegundos' }) => {
        return (
            <Row className="renovacion-toolbar" style={{ marginBottom: 16, background: '#f0f2f5', padding: '8px', borderRadius: '4px' }} align="middle">
                <Col flex="auto">
                    <Space wrap> {/* 'wrap' permite que los botones bajen de línea en pantallas muy pequeñas */}
                        <Button type="primary" icon={<SearchOutlined />} loading={loading} onClick={onSearch}>
                        Buscar
                        </Button>
                        <Button className="policy-renew-generate-button" icon={<FileAddOutlined />} onClick={onGenerate}>
                        Generar Lote
                        </Button>
                        <Button icon={<ClearOutlined />} onClick={onClear}>
                        Limpiar Selección
                        </Button>
                        <Button className="policy-renew-export-button" icon={<FileAddOutlined />} loading={exportLoading} disabled={exportLoading} onClick={onExport}>
                        Exportar
                        </Button>
                        {/*<Button icon={<SafetyCertificateOutlined />}>
                        Supervisor de Procesos
                        </Button>
                        <Button icon={<ArrowLeftOutlined />}>
                        Regresar
                        </Button>*/}
                    </Space>
                </Col>
                {/* Espacio para totales si se requiere alineado a la derecha */}
                <Col flex="none" style={{ paddingLeft: '10px', fontSize: '12px', color: '#666' }}>
                    Total Registros: {searchTotal} | Tiempo: {tiempoEjecucion}
                </Col>
            </Row>
        );
    };

    const getColorByStatus = (status) => {
        switch (status) {
        case 'Borrador':
            return 'green'; 
        case 'Pendiente':
            return 'orange';
        case 'Finalizado':
            return 'blue';
        case 'Rechazado':
            return 'red';
        default:
            return 'green';
        }
    };

    const PolicyTable = ({ data, loading, searchTotal, pagination, handleTableChange, rowSelection }) => {

        const columns = useMemo(() => [
            { title: 'Id', dataIndex: 'codigo', width: 80, align: 'center' },
            { title: 'Póliza', dataIndex: 'poliza', width: 150, ellipsis: true },
            { title: 'Año', dataIndex: 'anio', width: 60, align: 'center' },
            { title: 'Mes', dataIndex: 'mes', width: 50, align: 'center' },
            { title: 'Ramo', dataIndex: 'ramo', width: 100, ellipsis: true },
            { title: 'Producto', dataIndex: 'plan', width: 150, ellipsis: true },
            { title: 'Estado', dataIndex: 'estado', width: 100 },
            { title: 'Tipo Póliza', dataIndex: 'tipoPoliza', width: 110 },
            { title: 'Inicia', dataIndex: 'inicia', width: 80, render: renderDate, align: 'center' },
            { title: 'Vence', dataIndex: 'vence', width: 80, render: renderDate, align: 'center' },
            { title: 'Asegurado', dataIndex: 'asegurado', width: 200, ellipsis: true },
            { title: 'Días V.', dataIndex: 'diasV', width: 80, align: 'center' },
            //{ title: 'Oferta', dataIndex: 'oferta', width: 90 },
            { title: 'Pendiente', dataIndex: 'pendiente', width: 90, align: 'right', render: (text) => Number(text).toFixed(2) },
            { title: 'Fecha Creación', dataIndex: 'fechaCreacion', width: 80, render: renderDate, align: 'center' },
            { title: 'Lote', dataIndex: 'batchId', width: 80, align: 'center'}
        ], []);

        return (
            <Table
            className="renovacion-view"
            rowSelection={rowSelection}
            rowClassName={(record) => {
                if (Number(record && record.batchId || 0) > 0) {
                    return 'fila-en-proceso-renovacion';
                }

                return !record.bRenovar ? 'fila-no-renovar' : '';
            }}
            columns={columns}
            dataSource={data}
            loading={loading}
            onChange={handleTableChange}
            size="small" // Para que se parezca más a la densidad de la imagen
            pagination={{
                current: pagination.current,
                pageSize: pagination.pageSize,
                total: searchTotal,
                showSizeChanger: true,
                showQuickJumper: true,
                //showTotal: (total, range) => `Mostrando ${range[0]}-${range[1]} de ${searchTotal}`,
                pageSizeOptions: ['10','25','50', '100' , '200'],
                defaultPageSize: 50
            }}
            // CLAVE PARA RESPONSIVE: Permite scroll horizontal en pantallas pequeñas
            scroll={{ x: 'max-content', y: 500 }}
            bordered
            rowKey='lifePolicyId'
            />
        );
    };
    
    const BatchTable = ({ data, loading,searchTotal, pagination, handleTableChange, handleViewDetail, reloadData, onOpenModal }) => {

        const columns = useMemo(() => [
            { title: 'Id', dataIndex: 'id', width: 60 },
            { title: 'Nombre', dataIndex: 'name', width: 150, ellipsis: true },
            { title: 'Creacion', dataIndex: 'created', width: 80,render: renderDate },
            {
              title: 'Resultado',
              width: 200,
              align: 'left',
              render: (_, record) => {
                const correctos = Math.max(
                  Number(record.success || 0),
                  0
                );
                const noRenovados = Math.max(Number(record.records || 0) - correctos, 0);
                record.noRenovados = noRenovados;

                return (
                  <div style={{ lineHeight: '16px', fontSize: 12, whiteSpace: 'nowrap' }}>
                    <div>
                      <strong>Total:</strong> {record.records}
                      {' | '}
                      <strong>Procesados:</strong> {correctos}
                    </div>
                    <div>
                      <Tooltip title="Renovados">
                        <span style={{ color: '#52c41a', cursor: 'help' }}>
                          ✅ {correctos}
                        </span>
                      </Tooltip>

                      {' | '}

                      <Tooltip title="No Renovados">
                        <span style={{ color: '#faad14', cursor: 'help' }}>
                          🚫 {record.noRenovados == null ? 0 : record.noRenovados}
                        </span>
                      </Tooltip>
                    </div>
                  </div>
                );
              }
            },
            { title: 'Progreso', dataIndex: 'processed', width: 80, ellipsis: true, align: 'center', 
             render: (_, record) => (
                <Progress
                  percent={record.records > 0 ? Math.min(100, Math.round((Number(record.success || 0) / Number(record.records)) * 100)) : 0}
                  size="small"
                  status={Number(record.processed || 0) >= Number(record.records || 0) ? 'success' : 'active'}
                />
              )
            },
            { title: 'Usuario', dataIndex: 'user', width: 200 },
            {
              title: t('Action'),
              width: 130,
              fixed: 'right',
              align: 'center',
              render: (_, record) => {

                const { Process = {}, wfId, id } = record || {};
                const {
                  formId = 0,
                  iniciando,
                  entityState,
                  estado,
                  userActions
                } = Process;

                const actions = JSON.parse(userActions || '[]');

                const nextDisabled = record.estadoWf === 'Ejecutado';

                const workflowColor = nextDisabled
                  ? '#ff4d4f'   // rojo
                  : '#52c41a';  // verde

                const gotoStep = (direction) => {

                  if (wfId <= 0) return;

                  if (record.estadoWf === 'Ejecutado') {
                    notification.warn({
                      message: t('Closed Batch'),
                      description: t('Executed batch cannot be modified'),
                      duration: 3
                    });
                    return;
                  }

                  exe("GotoStep", {
                    procesoId: wfId,
                    estado: direction,
                    userValues: "{}",
                    isNonInterruptingEvent: false,
                    process: null
                  }).then(() => {
                    reloadData();
                  });
                };

                return (
                  <Space size={4}>

                    {/* Workflow option is intentionally disabled and kept as a future reference. */}
                    {false && (
                    <Popover
                      trigger="click"
                      placement="bottom"
                      content={
                        <div style={{ minWidth: 220 }}>

                          <Space
                            direction="vertical"
                            style={{ width: '100%' }}
                          >

                            <Tag
                              color={
                                entityState === 'DRAFT'
                                  ? 'blue'
                                  : entityState === 'ACTIVE'
                                  ? 'green'
                                  : 'red'
                              }
                            >
                              {estado}
                            </Tag>

                            <Button
                              block
                              size="small"
                              disabled={iniciando}
                              onClick={() => gotoStep('_previous')}
                            >
                              <BackIcon /> {t('Previous')}
                            </Button>

                            {!nextDisabled && formId <= 0 && (
                              <Button
                                block
                                type="primary"
                                size="small"
                                onClick={() => gotoStep('_next')}
                              >
                                {t('Next')} <NextIcon />
                              </Button>
                            )}

                            {formId > 0 && (
                              <Button
                                block
                                size="small"
                                onClick={() => onOpenModal(record)}
                              >
                                <WarningIcon /> {t('Required Form')}
                              </Button>
                            )}

                          </Space>

                        </div>
                      }
                    >
                      <Tooltip
                        title={`${t('Workflow')} - ${estado || t('Unknown')}`}
                      >
                        <Button
                          shape="circle"
                          size="small"
                          icon={<CaretRightOutlined />}
                          style={{
                            color: workflowColor,
                            borderColor: workflowColor
                          }}
                        />
                      </Tooltip>
                    </Popover>
                    )}

                    {/* DETALLE */}
                    <Tooltip title={t('View batch detail')}>
                      <Button
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => handleViewDetail(id, wfId)}
                      />
                    </Tooltip>

                    {/* MÁS OPCIONES */}
                    <Popover
                      trigger="click"
                      placement="left"
                      content={
                        <Space direction="vertical">

                          {/* Open workflow is intentionally disabled and kept as a future reference. */}
                          {false && (
                          <a href={`#/activity/${wfId}`}>
                            <Button
                              block
                              size="small"
                            >
                              {t('Open workflow')}
                            </Button>
                          </a>
                          )}

                          {actions.length > 0 && (
                            <div>
                              {actions.map((a, i) => (
                                <Tag key={i}>
                                  {a}
                                </Tag>
                              ))}
                            </div>
                          )}

                        </Space>
                      }
                    >
                      {/* More options is intentionally disabled and kept as a future reference. */}
                      {false && (
                      <Tooltip title={t('More options')}>
                        <Button
                          size="small"
                          icon={<MoreOutlined />}
                        />
                      </Tooltip>
                      )}
                    </Popover>

                  </Space>
                );
              }
            }
            
        ], [t, handleViewDetail, reloadData, onOpenModal]);
              
        return (
          <div className="renovacion-view renovacion-batch-table">
            <Table
            //rowSelection={rowSelection}
            columns={columns}
            dataSource={data}
            loading={loading}
            onChange={handleTableChange}
            size="small" // Para que se parezca más a la densidad de la imagen
            pagination={{
                current: pagination && pagination.current ? pagination.current : 1,
                pageSize: pagination && pagination.pageSize ? pagination.pageSize : 25,
                total: searchTotal,
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total, range) => `Mostrando ${range[0]}-${range[1]} de ${searchTotal}`,
                pageSizeOptions: ['10','25','50'],
                defaultPageSize: 25
            }}
            // CLAVE PARA RESPONSIVE: Permite scroll horizontal en pantallas pequeñas
            scroll={{ x: 'max-content', y: 800 }}
            bordered
            rowKey='id'
            />
          </div>
        );
    };

    const TabContent1 = ({handleSearchBatch, setActiveTab}) => {
        const [loading, setLoading] = useState(false);
        // Aquí podrías manejar el estado de los datos filtrados
        const [searchTotal, setSearchTotal] = useState(0);
        const [tableData, setTableData] = useState([]);
        const [tiempoEjecucion, setTiempo] = useState('0 milisegundos');
        const [form] = Form.useForm();
        const [pagination, setPagination] = useState({ current: 1, pageSize: 50, total: 0 });        
        const [selectedRowKeys, setSelectedRowKeys] = useState([]);
        const [batchGenerationVisible, setBatchGenerationVisible] = useState(false);
        const [batchGenerationProgress, setBatchGenerationProgress] = useState(0);
        const [batchGenerationText, setBatchGenerationText] = useState('');
        const [exportLoading, setExportLoading] = useState(false);

        const onSelectChange = (newSelectedRowKeys) => {
            console.log('selectedRowKeys changed: ', newSelectedRowKeys);
            setSelectedRowKeys(newSelectedRowKeys);
        };

        const rowSelection = {
            selectedRowKeys,
            onChange: onSelectChange,
            getCheckboxProps: (record) => ({
                disabled: record.batchId > 0 || record.bRenovar == false, 
                name: record.poliza, 
            }),
        };

        // DatePicker values represent a Panama calendar date. Convert that
        // calendar date to an explicit UTC boundary before querying SQL.
        const formatPanamaUtcBoundary = (date, addDay) => {
            if (!date || typeof date.format !== 'function') {
                return '';
            }

            const parts = date.format('YYYY-MM-DD').split('-').map(Number);
            if (parts.length !== 3 || parts.some(value => !Number.isInteger(value))) {
                return '';
            }

            const utcDate = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 5, 0, 0, 0));
            if (addDay) {
                utcDate.setUTCDate(utcDate.getUTCDate() + 1);
            }

            const yyyy = utcDate.getUTCFullYear();
            const mm = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
            const dd = String(utcDate.getUTCDate()).padStart(2, '0');
            const hh = String(utcDate.getUTCHours()).padStart(2, '0');

            return `${yyyy}-${mm}-${dd} ${hh}:00:00.000`;
        }

        const getFilterValues = () => {
            const values = form.getFieldsValue();
            if (!values.estadoRenovacion) {
                form.setFieldsValue({ estadoRenovacion: 'SIN_ACCION' });
                return { ...values, estadoRenovacion: 'SIN_ACCION' };
            }

            return values;
        };

        const handleSearch = () => {
            const newPagination = { ...pagination, current: 1 };
            setPagination(newPagination);
            const params = {
                pagination: newPagination,
                loading: true,
                total: 0,
                data: tableData,
                formulario: getFilterValues(),
            };
            loadDataPolizas(params);
        };

        const handleTableChange = (newPagination) => {
            setPagination(newPagination);
            const params = {
                pagination: newPagination,
                loading: true,
                data: tableData,
                formulario: getFilterValues(),
            };
            loadDataPolizas(params);
        }

        const ensureExcelLibrary = () => {
            if (typeof XLSX !== 'undefined') {
                return Promise.resolve(true);
            }

            return exe('ExeChain', {
                chain: 'cmdLoadLibrariesGroupedBordereau',
                context: '{}'
            }).then(response => {
                const libraries = response && response.outData ? response.outData : {};
                const xlsxLibrary = libraries.XLSX || libraries.xlsx || libraries.xlsxJs;

                if (typeof xlsxLibrary === 'string') {
                    eval(xlsxLibrary);
                } else if (xlsxLibrary) {
                    window.XLSX = xlsxLibrary;
                }

                return typeof XLSX !== 'undefined';
            });
        };

        const handleExport = () => {
            if (!searchTotal) {
                notification.warning({ message: 'Advertencia', description: 'Realice una búsqueda antes de exportar.' });
                return;
            }

            setExportLoading(true);

            const values = getFilterValues();
            const requestedSize = Number(searchTotal) > 0 ? Number(searchTotal) : 10000;
            const formValues = values || {};
            let extraParametros = '';

            if (formValues.noPoliza) extraParametros += `, policyId:${formValues.noPoliza}`;
            if (formValues.ramo) extraParametros += `, ramo:'${formValues.ramo}'`;
            if (formValues.plan) extraParametros += `, producto:'${formValues.plan}'`;
            if (formValues.sucursal) extraParametros += `, sucursal:'${formValues.sucursal}'`;
            if (formValues.tipoPoliza) extraParametros += `, tipoPoliza:'${formValues.tipoPoliza}'`;
            if (formValues.estadoRenovacion) extraParametros += `, estadoRenovacion:'${formValues.estadoRenovacion}'`;
            if (formValues.venceDesde) {
                const venceDesdeUtc = formatPanamaUtcBoundary(formValues.venceDesde, false);
                if (venceDesdeUtc) extraParametros += `, venceDesde:'${venceDesdeUtc}'`;
            }
            if (formValues.venceHasta) {
                const venceHastaUtc = formatPanamaUtcBoundary(formValues.venceHasta, false);
                const venceHastaExclusiveUtc = formatPanamaUtcBoundary(formValues.venceHasta, true);
                if (venceHastaUtc) extraParametros += `, venceHasta:'${venceHastaUtc}'`;
                if (venceHastaExclusiveUtc) extraParametros += `, venceHastaExclusive:'${venceHastaExclusiveUtc}'`;
            }
            if (formValues.venceEn) extraParametros += `, venceEn:${formValues.venceEn}`;

            exe('ExeChain', {
                    chain: 'cmdPolicyFilterLoteRenew',
                    context: `{row:{currentPage:1, pageSize:${requestedSize}${extraParametros}}}`
                })
                .then(response => {
                    if (!response || !response.ok) {
                        throw new Error(response && response.msg ? response.msg : 'No fue posible exportar las pólizas.');
                    }

                    const result = response.outData || {};
                    // The chain answers ok:false with its reason (e.g. a database timeout): report it, not «no records».
                    if (result.ok === false) {
                        throw new Error(result.msg || 'No fue posible exportar las pólizas.');
                    }
                    const sourceRows = Array.isArray(result.data) ? result.data : [];
                    const rows = sourceRows;

                    if (!rows.length) {
                        notification.info({ message: 'Información', description: 'No existen registros para exportar.' });
                        return Promise.resolve();
                    }

                    return ensureExcelLibrary().then(excelAvailable => {
                        if (!excelAvailable) {
                            throw new Error('La exportación a Excel no está disponible.');
                        }

                        const exportRows = rows.map(row => ({
                            Id: row.codigo || '',
                            Póliza: row.poliza || '',
                            Año: row.anio || '',
                            Mes: row.mes || '',
                            Ramo: row.ramo || '',
                            Producto: row.plan || '',
                            Estado: row.estado || '',
                            'Tipo Póliza': row.tipoPoliza || '',
                            Inicia: renderDate(row.inicia),
                            Vence: renderDate(row.vence),
                            Asegurado: row.asegurado || '',
                            'Días V.': row.diasV || '',
                            Pendiente: row.pendiente === null || row.pendiente === undefined ? '' : row.pendiente,
                            'Fecha Creación': renderDate(row.fechaCreacion),
                            Lote: row.batchId || ''
                        }));
                        const workbook = XLSX.utils.book_new();
                        const worksheet = XLSX.utils.json_to_sheet(exportRows);
                        XLSX.utils.book_append_sheet(workbook, worksheet, 'Pólizas');
                        XLSX.writeFile(workbook, `polizas-renovacion-${Date.now()}.xlsx`);
                    });
                })
                .catch(error => {
                    notification.error({ message: 'Error', description: error && error.message ? error.message : String(error) });
                })
                .finally(() => setExportLoading(false));
        };

        const loadDataPolizas =(params = {}) => {
            setLoading(params.loading);
            const form = params.formulario || {};
            let extraParametros = "";
            const inicio = performance.now();

            if(form.noPoliza) extraParametros += `, policyId:${form.noPoliza}`;
            if(form.ramo) extraParametros += `, ramo:'${form.ramo}'`;
            if(form.plan) extraParametros += `, producto:'${form.plan}'`;
            if(form.sucursal) extraParametros += `, sucursal:'${form.sucursal}'`;
            if(form.tipoPoliza) extraParametros += `, tipoPoliza:'${form.tipoPoliza}'`;
            if(form.estadoRenovacion) extraParametros += `, estadoRenovacion:'${form.estadoRenovacion}'`;
            if(form.venceDesde) {
                const venceDesdeUtc = formatPanamaUtcBoundary(form.venceDesde, false);
                if (venceDesdeUtc) extraParametros += `, venceDesde:'${venceDesdeUtc}'`;
            }
            if(form.venceHasta) {
                const venceHastaUtc = formatPanamaUtcBoundary(form.venceHasta, false);
                const venceHastaExclusiveUtc = formatPanamaUtcBoundary(form.venceHasta, true);
                if (venceHastaUtc) extraParametros += `, venceHasta:'${venceHastaUtc}'`;
                if (venceHastaExclusiveUtc) extraParametros += `, venceHastaExclusive:'${venceHastaExclusiveUtc}'`;
            }
            if(form.venceEn) extraParametros += `, venceEn:${form.venceEn}`;

            setSearchTotal(0);

            const context = `{row:{currentPage:${params.pagination.current}, pageSize:${params.pagination.pageSize}${extraParametros}}}`;

            exe("ExeChain",{
                chain: "cmdPolicyFilterLoteRenew",
                context: context
            })
            .then(r => {
                if( r.ok){
                    const salida = r.outData || {};
                    const respuesta = salida && salida.response && !Array.isArray(salida.response)
                        ? salida.response
                        : salida;
                    // The chain answers ok:false with its reason (e.g. a database timeout): show it instead of an empty table.
                    if (respuesta && respuesta.ok === false) {
                        setTableData([]);
                        setPagination({ ...params.pagination, total: 0 });
                        notification.error({ message: 'Error', description: respuesta.msg || 'No fue posible consultar las pólizas.', duration: 10 });
                        setLoading(false);
                        return;
                    }
                    const polizaPaginada = Array.isArray(respuesta)
                        ? respuesta
                        : (Array.isArray(respuesta.data) ? respuesta.data : []);
                    const listaPoliza = polizaPaginada;
                    const totalRows = polizaPaginada.length > 0 && polizaPaginada[0]
                        ? Number(polizaPaginada[0].totalRows || 0)
                        : 0;
                    const totalPolizas = Number(
                        totalRows > 0
                            ? totalRows
                            : (!Array.isArray(respuesta) && respuesta.total !== undefined
                                ? respuesta.total
                                : (r.total || 0))
                    );

                    setSearchTotal(totalPolizas);

                    const fin = performance.now();
                    const duracionMs = (fin - inicio).toFixed(2);
                    setTiempo(`${duracionMs} milisegundos`);
                  
                    setTableData(listaPoliza);
                    setPagination({ ...params.pagination, total: totalPolizas });
                } else{
                    notification.error({ message: 'Error', description: r.msg, duration: 10 });
                }
                setLoading(false);
            })

        }

        const formatDate = (date) => {
            const yyyy = date.getFullYear();
            const mm = String(date.getMonth() + 1).padStart(2, "0"); // Mes (0–11)
            const dd = String(date.getDate()).padStart(2, "0");

            return `${yyyy}/${mm}/${dd}`;
        }

        const appContext = {
            getTableData: function () { return tableData || []; },
            getSelectedRowKeys: function () { return selectedRowKeys || []; },
            setLoading: setLoading,
            setSelectedRowKeys: setSelectedRowKeys,
            setActiveTab: setActiveTab,
            setBatchGenerationVisible: setBatchGenerationVisible,
            setBatchGenerationProgress: setBatchGenerationProgress,
            setBatchGenerationText: setBatchGenerationText,
            handleSearch: handleSearch,
            handleSearchBatch: handleSearchBatch
        };

        const getSelectedPolicies = () => {
            return appContext.getTableData().filter(item => appContext.getSelectedRowKeys().includes(item.lifePolicyId));
        }

        const getNextPolicyVersion = (policyId) => {
            return exe('LoadEntity', {
                entity: 'LifePolicy',
                filter: `id = ${policyId}`,
                fields: 'id,policyVersion',
                noTracking: true
            }).then(response => {
                if (!response || !response.ok) {
                    throw new Error(response && response.msg ? response.msg : 'No fue posible recuperar la versión actual de la póliza');
                }

                const policy = Array.isArray(response.outData)
                    ? response.outData[0]
                    : response.outData;
                if (!policy) {
                    throw new Error(`No se encontró la póliza ${policyId}`);
                }

                const currentVersion = Number(policy.policyVersion || 0);
                return currentVersion > 0 ? currentVersion + 1 : 1;
            });
        }

        const getSourcePolicyId = (policy) => Number(policy && (policy.codigo || policy.lifePolicyId) || 0);

        const getErrorText = (error) => error && error.message ? error.message : String(error);

        // AXX-9974: creates the offer only. Its preparation runs after the offer has joined its batch.
        const createPolicyOfferVersion = (policy) => {
            const sourcePolicyId = getSourcePolicyId(policy);
            if (!sourcePolicyId) {
                return Promise.reject(new Error(`La póliza ${policy.poliza || ''} no tiene un id válido`));
            }

            return ensureReceiptTypeCode(sourcePolicyId)
                .then(() => validatePolicyRenewalAvailability(sourcePolicyId, policy.poliza))
                .then(() => exe('AddPolicyVersion', {
                    // Each renewal starts a new policy version at version 1.
                    policyVersion: 1,
                    code: policy.poliza,
                    policyId: sourcePolicyId
                }))
                .then(response => {
                    if (!response || !response.ok) {
                        throw new Error(response && response.msg ? response.msg : `No fue posible generar la oferta de la póliza ${policy.poliza}`);
                    }

                    const newPolicyVersion = response.outData && response.outData.newPolicyVersion ? response.outData.newPolicyVersion : null;
                    const newPolicyId = newPolicyVersion ? Number(newPolicyVersion.id || 0) : 0;

                    if (!newPolicyId) {
                        throw new Error(`No se recibió el id de la oferta generada para la póliza ${policy.poliza}`);
                    }

                    return newPolicyId;
                });
        }

        const runOfferPreparationStep = (label, text, chain, context) => {
            setBatchGenerationText(text);

            return exe("ExeChain", {
                chain: chain,
                context: context
            }).then(response => {
                if (!response || response.ok === false) {
                    throw new Error(`${label}: ${response && response.msg ? response.msg : 'sin respuesta'}`);
                }

                return response;
            });
        }

        // The same four chains, in the same order and with the same context, that ran right after AddPolicyVersion.
        const prepareRenewalOffer = (policy, newPolicyId) => {
            const sourcePolicyId = getSourcePolicyId(policy);

            return runOfferPreparationStep('Limpieza de recargos', `Limpiando recargos de la oferta ${policy.poliza}`,
                    "cmdClearPolicyLoadings", `{ policyId: ${newPolicyId} }`)
                .then(() => runOfferPreparationStep('Vigencia', `Actualizando vigencia de la oferta ${policy.poliza}`,
                    "cmdUpdatePolicyRenewalPeriod", `{ policyId: ${newPolicyId}, renewalPolicyId: ${sourcePolicyId} }`))
                .then(() => runOfferPreparationStep('Edad actuarial / depreciación', `Actualizando edad actuarial de la oferta ${policy.poliza}`,
                    "cmdUpdateRenewalActuarialAge", `{ offerPolicyId: ${newPolicyId} }`))
                .then(() => runOfferPreparationStep('Valores GAP', `Actualizando valores GAP de la oferta ${policy.poliza}`,
                    "cmdActualizarValoresRenovacionGAP", `{ offerPolicyId: ${newPolicyId} }`));
        }

        const ensureReceiptTypeCode = (policyId) => {
            return exe('LoadEntity', {
                entity: 'LifePolicy',
                filter: `id = ${policyId}`,
                fields: 'id,receiptTypeCode',
                noTracking: true
            }).then(response => {
                if (!response || !response.ok) {
                    throw new Error(
                        response && response.msg
                            ? response.msg
                            : `No fue posible validar el tipo de recibo de la póliza ${policyId}`
                    );
                }

                const sourcePolicy = Array.isArray(response.outData)
                    ? response.outData[0]
                    : response.outData;
                if (!sourcePolicy) {
                    throw new Error(`No se encontró la póliza ${policyId}`);
                }

                const receiptTypeCode = sourcePolicy.receiptTypeCode;
                const isMissingReceiptType = receiptTypeCode === null
                    || receiptTypeCode === undefined
                    || String(receiptTypeCode).trim() === '';

                if (!isMissingReceiptType) {
                    return response;
                }

                return exe('SetField', {
                    entity: 'LifePolicy',
                    entityId: policyId,
                    fieldValue: '[receiptTypeCode]=1'
                }).then(updateResponse => {
                    if (!updateResponse || updateResponse.ok === false) {
                        throw new Error(
                            updateResponse && updateResponse.msg
                                ? updateResponse.msg
                                : `No fue posible asignar el tipo de recibo de la póliza ${policyId}`
                        );
                    }

                    return updateResponse;
                });
            });
        }

        const validatePolicyRenewalAvailability = (policyId, policyCode) => {
            return exe('DoQuery', {
                sql: `SELECT TOP 1 id
                      FROM LifePolicy
                      WHERE originalPolicyId = ${policyId}
                      ORDER BY id DESC;`
            }).then(response => {
                if (!response || response.ok === false) {
                    throw new Error(
                        response && response.msg
                            ? response.msg
                            : `No fue posible validar si la póliza ${policyCode || policyId} ya fue renovada.`
                    );
                }

                const rows = Array.isArray(response.outData) ? response.outData : [];
                if (rows.length > 0) {
                    const renewalId = Number(rows[0] && rows[0].id || 0);
                    throw new Error(
                        renewalId > 0
                            ? `La póliza ${policyCode || policyId} ya tiene una renovación registrada (${renewalId}).`
                            : `La póliza ${policyCode || policyId} ya tiene una renovación registrada.`
                    );
                }
            });
        }

        // AXX-9974: every selected policy is checked, in one query, before anything is created.
        // MSN-000323: a cancelled policy blocks the generation too, with its own message.
        const findPoliciesNotRenewable = (policies) => {
            const invalid = policies
                .filter(policy => !getSourcePolicyId(policy))
                .map(policy => `La póliza ${policy.poliza || ''} no tiene un id válido.`);
            const sourceIds = policies.map(getSourcePolicyId).filter(id => id > 0);
            if (!sourceIds.length) {
                return Promise.resolve(invalid);
            }

            return exe('DoQuery', {
                sql: `SELECT r.originalPolicyId, r.renewalId, lote.batchId
                      FROM (SELECT originalPolicyId, MAX(id) AS renewalId
                            FROM LifePolicy
                            WHERE originalPolicyId IN (${sourceIds.join(',')})
                            GROUP BY originalPolicyId) r
                      OUTER APPLY (
                          SELECT TOP 1 b.id AS batchId
                          FROM [Batch] b
                          JOIN [ImportConfig] ic ON ic.id = b.importConfigId
                          CROSS APPLY OPENJSON(b.jData) j
                          WHERE ic.[category] = 'ANNIVERSARYLOTEVIEW'
                            AND ISJSON(b.jData) > 0
                            AND TRY_CAST(JSON_VALUE(j.value, '$[4]') AS INT) = r.renewalId
                          ORDER BY b.id DESC
                      ) lote;`
            }).then(response => {
                if (!response || response.ok === false) {
                    throw new Error(response && response.msg ? response.msg : 'No fue posible validar si las pólizas ya fueron renovadas.');
                }

                const found = Array.isArray(response.outData) ? response.outData : [];
                return invalid.concat(found.map(row => {
                    const policy = policies.find(item => getSourcePolicyId(item) === Number(row.originalPolicyId));
                    const code = policy && policy.poliza ? policy.poliza : row.originalPolicyId;
                    const batchText = Number(row.batchId || 0) > 0 ? `, en el lote ${row.batchId}` : ', sin lote asociado';
                    return `La póliza ${code} ya tiene una renovación registrada (${row.renewalId}${batchText}).`;
                }));
            }).then(messages => loadCancelledPolicies(sourceIds).then(cancelled => messages.concat(cancelled.map(cancelledPolicyLine))));
        }

        // A lost answer of AddPolicyVersion can hide an offer that was created: look for it before giving up.
        // The selection was checked without renewals, so a draft renewal found now belongs to this run.
        const findOfferCreatedFor = (sourcePolicyId) => {
            return exe('DoQuery', {
                sql: `SELECT TOP 1 id
                      FROM LifePolicy
                      WHERE originalPolicyId = ${sourcePolicyId}
                        AND activeDate IS NULL
                      ORDER BY id DESC;`
            }).then(response => {
                const found = response && response.ok !== false && Array.isArray(response.outData) ? response.outData : [];
                return found.length > 0 ? Number(found[0].id || 0) : 0;
            }, () => 0);
        }

        const saveBatchRows = (batch, rows) => {
            // raw: SetField turns double quotes into single quotes unless raw, and jData is JSON.
            const jData = JSON.stringify(rows).replace(/'/g, "''");

            return exe('SetField', {
                entity: 'Batch',
                entityId: batch.id,
                fieldValue: `[jData]=N'${jData}', [records]=${rows.length}`,
                raw: true
            }).then(response => {
                if (!response || response.ok === false) {
                    throw new Error(response && response.msg ? response.msg : `No fue posible actualizar el lote ${batch.id}`);
                }
            });
        }

        async function addOfferToBatch(batch, rows, row) {
            const nextRows = rows.concat([row]);
            try {
                await saveBatchRows(batch, nextRows);
            } catch (firstError) {
                await saveBatchRows(batch, nextRows);
            }
            rows.push(row);
        }

        async function readBatchOfferIds(batchId) {
            const response = await exe('LoadEntity', {
                entity: 'Batch',
                fields: 'id,jData',
                filter: `id = ${batchId}`,
                noTracking: true
            });
            const stored = response && response.ok
                ? (Array.isArray(response.outData) ? response.outData[0] : response.outData)
                : null;
            if (!stored) {
                throw new Error(`No fue posible releer el lote ${batchId}`);
            }

            let storedRows = [];
            try {
                storedRows = JSON.parse(stored.jData || '[]');
            } catch (error) {
                throw new Error(`El detalle del lote ${batchId} no es un JSON válido`);
            }

            return (Array.isArray(storedRows) ? storedRows : [])
                .map(row => Number(Array.isArray(row) ? row[4] : 0))
                .filter(id => id > 0);
        }

        // AXX-9974: the batch exists, is named and closed before the first renewal is generated.
        async function createConfirmedRenewBatch() {
            const response = await createRenewBatch([], 0);
            if (!response || !response.ok) {
                throw new Error(response && response.msg ? response.msg : 'No fue posible crear el lote');
            }

            const created = Array.isArray(response.outData) && response.outData.length > 0 ? response.outData[0] : null;
            const batchId = Number(created && created.id || 0);
            if (batchId <= 0) {
                throw new Error('No se recibió la información del lote generado');
            }

            const renamed = await renameGeneratedBatch(created);
            if (!renamed || renamed.ok === false) {
                throw new Error(`El lote ${batchId} se creó, pero no fue posible nombrarlo. ${renamed && renamed.msg ? renamed.msg : ''}`);
            }
            await markGeneratedBatchFinished(created);
            await readBatchOfferIds(batchId);

            return { id: batchId, name: `${created.name}-${batchId}` };
        }

        async function generateOfferInBatch(batch, rows, policy) {
            const notes = [];
            let offerPolicyId = 0;
            let createError = null;
            try {
                offerPolicyId = await createPolicyOfferVersion(policy);
            } catch (error) {
                const sourcePolicyId = getSourcePolicyId(policy);
                offerPolicyId = sourcePolicyId > 0 ? await findOfferCreatedFor(sourcePolicyId) : 0;
                if (!offerPolicyId) {
                    return { notes: [`${policy.poliza}: no se generó la renovación. ${getErrorText(error)}`] };
                }
                createError = error;
            }

            try {
                await addOfferToBatch(batch, rows, [policy.codigo, policy.poliza, policy.codigo, "No", offerPolicyId]);
            } catch (error) {
                return {
                    notes: [`${policy.poliza}: la oferta ${offerPolicyId} no se pudo asociar al lote ${batch.id}. ${getErrorText(error)}`],
                    unlinkedOfferId: offerPolicyId
                };
            }

            if (createError) {
                notes.push(`${policy.poliza}: la generación respondió con error (${getErrorText(createError)}), pero la oferta ${offerPolicyId} existía y quedó en el lote ${batch.id}.`);
            }

            try {
                await prepareRenewalOffer(policy, offerPolicyId);
            } catch (error) {
                const detail = getErrorText(error).replace(/[.\s]+$/, '');
                notes.push(`${policy.poliza}: la oferta ${offerPolicyId} quedó en el lote ${batch.id}, pero su preparación no terminó. ${detail}. Revísela antes de cotizar.`);
            }

            return { notes: notes };
        }

        const showGenerationResult = (type, title, lines) => {
            Modal[type]({
                title: title,
                width: 680,
                okText: 'Aceptar',
                content: (
                    <div className="policy-renew-generation-result">
                        {lines.map((line, index) => (
                            <p key={index} style={{ marginBottom: 6 }}>{line}</p>
                        ))}
                    </div>
                )
            });
        }

        const createRenewBatch = (batchRows, records) => {
            const jData = JSON.stringify(batchRows);
            const nombreLote = `LOTE-${formatDate(new Date())}`;

            return exe('RepoBatch',{
                entity:{
                    importConfigId:64,
                    jData: jData,
                    name: nombreLote,
                    processingType:0,
                    records: records
                },
                operation:'ADD'
            });
        }

        const renameGeneratedBatch = (batch) => {
            if (!batch) {
                return Promise.resolve();
            }

            return exe('SetField',{
                entity:'Batch',
                entityId: batch.id,
                fieldValue:`[name]='${batch.name}-${batch.id}'`
            });
        }

        const markGeneratedBatchFinished = (batch) => {
            if (!batch || Number(batch.id || 0) <= 0) {
                return Promise.reject(new Error('No se recibió un lote válido para actualizar su estado'));
            }

            // The automatic renewal flow completes the batch intentionally to prevent manual execution.
            return exe('SetField', {
                entity: 'Batch',
                entityId: batch.id,
                fieldValue: "[status]='FINISHED'"
            }).then(response => {
                if (!response || response.ok === false) {
                    throw new Error(
                        response && response.msg
                            ? response.msg
                            : `No fue posible finalizar el lote ${batch.id}`
                    );
                }
            });
        }

        async function handleGenerate() {
            console.log('Generando ofertas...');            
            const selectedKeys = appContext.getSelectedRowKeys();
            if(!selectedKeys || selectedKeys.length === 0) {
                notification.warning({ message: 'Generar lote', description: 'Debe seleccionar al menos una póliza', duration: 5 });
                return;
            }

            const selectedPolicies = getSelectedPolicies();
            if (!selectedPolicies.length) {
                notification.warning({ message: 'Generar lote', description: 'No se encontraron pólizas válidas para generar el lote', duration: 5 });
                return;
            }

            setLoading(true);
            setBatchGenerationVisible(true);
            setBatchGenerationProgress(0);
            setBatchGenerationText('Validando las pólizas seleccionadas...');

            let batch = null;
            let blocked = [];
            let fatalError = '';
            let notes = [];
            const rows = [];
            const unlinked = [];

            try {
                // 1. Every selected policy is validated before anything is created.
                blocked = await findPoliciesNotRenewable(selectedPolicies);

                if (!blocked.length) {
                    // 2. The batch first: no renewal is generated until it exists.
                    setBatchGenerationText('Creando lote de renovación...');
                    batch = await createConfirmedRenewBatch();

                    // 3. Each offer joins the batch as soon as it exists, then it is prepared.
                    const total = selectedPolicies.length;
                    for (let index = 0; index < total; index++) {
                        const policy = selectedPolicies[index];
                        const step = index + 1;

                        setBatchGenerationText(`Lote ${batch.id}: generando oferta ${step} de ${total}: ${policy.poliza}`);
                        setBatchGenerationProgress(Math.round(((step - 1) / total) * 100));

                        const outcome = await generateOfferInBatch(batch, rows, policy);
                        notes = notes.concat(outcome.notes || []);
                        if (outcome.unlinkedOfferId) {
                            // Never create another offer while one is outside its batch.
                            unlinked.push(outcome.unlinkedOfferId);
                            break;
                        }

                        setBatchGenerationProgress(Math.round((step / total) * 100));
                    }

                    // 4. The batch is read back: every offer generated must be in it.
                    const storedIds = await readBatchOfferIds(batch.id);
                    rows.forEach(row => {
                        if (storedIds.indexOf(Number(row[4])) < 0) {
                            unlinked.push(Number(row[4]));
                        }
                    });

                    setBatchGenerationProgress(100);
                    setBatchGenerationText(`Lote ${batch.id} generado`);
                }
            } catch (error) {
                fatalError = getErrorText(error);
            } finally {
                setLoading(false);
                setTimeout(() => {
                    setBatchGenerationVisible(false);
                    setBatchGenerationProgress(0);
                    setBatchGenerationText('');
                }, 700);
            }

            if (batch) {
                setSelectedRowKeys([]);
                setActiveTab("2");
                handleSearchBatch();
                handleSearch();
            }

            if (blocked.length) {
                showGenerationResult('warning', 'No se generó el lote', blocked.concat([
                    'No se creó ningún lote ni ninguna renovación. Quite esas pólizas de la selección e intente de nuevo.'
                ]));
                return;
            }

            const summary = batch
                ? `Lote ${batch.id} (${batch.name}): ${rows.length} de ${selectedPolicies.length} renovación(es) asociada(s).`
                : 'No se generó ninguna renovación.';

            if (fatalError || unlinked.length) {
                const lines = [summary].concat(fatalError ? [fatalError] : [], notes);
                if (unlinked.length) {
                    lines.push(`Ofertas sin lote: ${unlinked.join(', ')}. La generación se detuvo; repórtelas a soporte.`);
                }
                showGenerationResult('error', batch ? `Lote ${batch.id} incompleto` : 'No se generó el lote', lines);
                return;
            }

            if (notes.length) {
                showGenerationResult('warning', `Lote ${batch.id} generado con observaciones`, [summary].concat(notes));
                return;
            }

            notification.info({ message: 'Lote generado', description: `Se ha creado el lote ${batch.id} con ${rows.length} renovación(es)`, duration: 10 });
        };

        const handleClearSelection = () => {
            console.log('Limpiando selección...');
            // Lógica para limpiar la selección de la tabla
          setSelectedRowKeys([]);
        };

        return (
            <div className="renovacion-tab-content renovacion-batch-content" style={{ padding: '20px', backgroundColor: '#fff' }}>
            {/* 1. Sección de Filtros Reutilizable */}
            <FilterSection form={form}/>

            <div style={{ marginTop: '20px' }}>
                {/* 2. Barra de Herramientas Reutilizable */}
                <ActionToolbar
                    loading={loading}
                    onSearch={handleSearch}
                    onGenerate={handleGenerate}
                    onClear={handleClearSelection}
                    onExport={handleExport}
                    exportLoading={exportLoading}
                    searchTotal={searchTotal}
                    tiempoEjecucion={tiempoEjecucion}
                />

                {/* 3. Tabla de Datos Reutilizable */}
                <PolicyTable 
                    data={tableData} 
                    loading={loading} 
                    searchTotal={searchTotal} 
                    pagination={pagination}
                    handleTableChange={handleTableChange}
                    tiempoEjecucion={tiempoEjecucion}
                    rowSelection={rowSelection}
                />
            </div>
            <Modal
                title="Generando lote de renovación"
                open={batchGenerationVisible}
                footer={null}
                closable={false}
                maskClosable={false}
            >
                <Space direction="vertical" style={{ width: '100%' }}>
                    <div>{batchGenerationText}</div>
                    <Progress percent={batchGenerationProgress} status={batchGenerationProgress >= 100 ? 'success' : 'active'} />
                </Space>
            </Modal>
            </div>
        );
    };

    const TabContent2 = ({ tableDataBatch,loadingBatch,searchTotalBatch,paginationBatch,handleTableChangeBatch,handleSearchBatch, handleViewDetail, onOpenModal }) => {

        return (
            <div className="renovacion-tab-content" style={{ padding: '20px', backgroundColor: '#fff' }}>
            {/* 1. Sección de Filtros Reutilizable */}
            <div style={{ marginTop: '20px' }}>
                {/* 2. Barra de Herramientas Reutilizable */}
                <div className="renovacion-toolbar" style={{ marginBottom: 16 }}>
                    <Space size="large">
                        <Button type="text" onClick={handleSearchBatch} icon={<ReloadOutlined />} style={{ color: '#1890ff' }}>
                            Actualizar
                        </Button>
                    </Space>
                </div>
                {/* 3. Tabla de Datos Reutilizable */}
                <BatchTable 
                    data={tableDataBatch} 
                    loading={loadingBatch} 
                    searchTotal={searchTotalBatch} 
                    pagination={paginationBatch}
                    handleTableChange={handleTableChangeBatch}
                    handleViewDetail={handleViewDetail}
                    reloadData={handleSearchBatch}
                    onOpenModal={onOpenModal}
                />
            </div>
            </div>
        );
    }

    /********************************************/
    //Tab 3 de detalle del lote
    /********************************************/

    const ActionToolbarDetail = ({ loading, processActive, processType, onCalculate, onRenew, onRefresh, onExport, exportLoading, onViewResults, onRemove, percent, loteId}) => {
        const quoteMenu = (
          <Menu onClick={(item) => onCalculate(item.key)}>
            <Menu.Item key="selection">Cotizar selección</Menu.Item>
            <Menu.Item key="all">Cotizar todos</Menu.Item>
          </Menu>
        );
        const renewMenu = (
          <Menu onClick={(item) => onRenew(item.key)}>
            <Menu.Item key="selection">Renovar seleccionadas</Menu.Item>
            <Menu.Item key="all">Renovar todas (pendientes)</Menu.Item>
          </Menu>
        );

        return (
          <Row
            className="renovacion-toolbar"
            style={{ marginBottom: 16, background: '#f0f2f5', padding: '8px', borderRadius: '4px' }}
            align="middle"
            gutter={[16, 16]}
          >
            {/* BOTONES */}
            <Col flex="auto">
              <Button.Group className="policy-renew-action-group">
                <Dropdown overlay={quoteMenu} trigger={['click']}>
                  <Button className="policy-renew-quote-button" icon={<CalculatorOutlined />} loading={loading} disabled={processActive}>
                    Cotizar <ArrowDown />
                  </Button>
                </Dropdown>
                <Dropdown overlay={renewMenu} trigger={['click']}>
                    <Button type="primary" className="policy-renew-button" icon={<PlusOutlined />} loading={loading} disabled={processActive}>
                    Renovar <ArrowDown />
                  </Button>
                </Dropdown>
                {/* Re-execution is no longer available from this toolbar.
                <Button
                  icon={<PlusOutlined />}
                  loading={loading}
                  onClick={() => {
                    Modal.confirm({
                      title: 'Generar nuevo lote',
                      content: `Se generará un nuevo lote con las pólizas marcadas como "No renovar". ¿Desea continuar?`,
                      okText: 'Sí',
                      cancelText: 'No',
                      okType: 'primary',
                      onOk() {
                        onGenerateExcluded();
                      }
                    });
                  }}
                >
                  Re-Ejecutar
                </Button> */}
                <Button
                  className="policy-renew-errors-button"
                  danger
                  onClick={() => onViewResults()}
                  icon={<EyeOutlined />}
                >
                  Ver Errores
                </Button>
                {/* MSN-000322: unissued offers (pending or in error) leave the batch */}
                <Button
                  className="policy-renew-remove-button"
                  danger
                  icon={<DeleteOutlined />}
                  loading={loading}
                  disabled={processActive || !loteId}
                  onClick={() => onRemove()}
                >
                  Eliminar del lote
                </Button>
              </Button.Group>
        
              <Space size="middle" align="center">
                <Button
                  type="text"
                  onClick={() => onRefresh()}
                  icon={<ReloadOutlined />}
                  style={{ color: '#1890ff' }}
                >
                  Actualizar
                </Button>

                <Button
                  className="policy-renew-export-button"
                  onClick={() => onExport()}
                  icon={<FileAddOutlined />}
                  loading={exportLoading}
                  disabled={exportLoading || !loteId}
                >
                  Exportar
                </Button>

                {loteId > 0 && (
                  <Badge
                    color="blue"
                    text={<strong>Lote #{loteId}</strong>}
                  />
                )}
              </Space>
            </Col>

            {/* PROGRESS BAR */}
            <Col flex="300px" style={{ marginRight: 25, paddingRight: 25 }}>
              <Progress 
                className="policy-renew-progress"
                percent={percent}
                format={(p) => `${p}% - ${p == 0 ? 'En Espera' : (p == 100 ? "Finalizado": (processType === 'issuance' ? "Emitiendo..." : "Cotizando..."))}`}
                size="small"
                status={percent === 100 ? 'success' : 'active'}  />
            </Col>

          </Row>
        );
    };

    const ResultRenewQuoteBatchTable = ({ data, loading, total, pagination, handleTableChange }) => {

        const columns = useMemo(() => [
          { title: 'Id Proceso', dataIndex: 'idProceso', width: 120, align: 'center', render: (_, record) => record.idProceso || record.IdProceso || record.processId || record.ProcessId },
          { title: 'Poliza', dataIndex: 'poliza', width: 160, ellipsis: true, render: (_, record) => record.poliza || record.Poliza || record.policy || record.Policy },
          { title: 'Mensaje', dataIndex: 'mensaje', ellipsis: true, render: (_, record) => record.mensaje || record.Mensaje || record.message || record.Message }
        ], []);

        return (
          <Table
            columns={columns}
            dataSource={data}
            loading={loading}
            onChange={handleTableChange}
            size="small"
            pagination={{
                current: pagination.current,
                pageSize: pagination.pageSize,
                total: total,
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total, range) => `Mostrando ${range[0]}-${range[1]} de ${total}`,
                pageSizeOptions: ['10','25','50', '100' , '200']
            }}
            scroll={{ x: 'max-content', y: 500 }}
            bordered
            rowKey={(record, index) => `${record.idProceso || record.IdProceso || record.processId || 'proceso'}-${record.poliza || record.Poliza || record.policy || 'poliza'}-${index}`}
          />
        );
    };

    const ResultRenewQuoteBatchModal = ({ visible, data, loading, total, pagination, handleTableChange, onCancel }) => {
        return (
          <Modal
            title="Resultados"
            className="renovacion-view"
            open={visible}
            onCancel={onCancel}
            footer={null}
            width={900}
            destroyOnClose
          >
            <ResultRenewQuoteBatchTable
              data={data}
              loading={loading}
              total={total}
              pagination={pagination}
              handleTableChange={handleTableChange}
            />
          </Modal>
        );
    };

    const LoteDetalleTable = ({ tableData, loading, searchTotal, pagination, handleTableChange, rowSelection, total, onViewPolicy }) => {

        const columns = useMemo(() => [
          { title: 'Número de lote', dataIndex: 'loteId', width: 110, align: 'center' },
          {
            title: 'Id Póliza',
            dataIndex: 'newLifePolicyId',
            width: 100,
            align: 'center',
            render: (value, record) => value || record.lifePolicyId || '-'
          },
          { title: 'Póliza', dataIndex: 'poliza', width: 100, ellipsis: true },
          { title: 'Producto', dataIndex: 'producto', width: 150, ellipsis: true },
          { title: 'Inicia', dataIndex: 'inicio', width: 80, render: renderDate, align: 'center' },
          { title: 'Vence', dataIndex: 'vence', width: 80, render: renderDate, align: 'center' },
          { title: 'Prima Pura', dataIndex: 'prima', width: 90, align: 'right', render: (text) => Number(text).toFixed(2) },
          { title: 'Recargo', dataIndex: 'recargo', width: 90, align: 'right', render: (text) => Number(text).toFixed(2) },
          { title: 'Descuento', dataIndex: 'descuento', width: 90, align: 'right', render: (text) => Number(text).toFixed(2) },
          { title: 'Prima Bruta', dataIndex: 'primaNeta', width: 90, align: 'right', render: (text) => Number(text).toFixed(2) },
          { title: 'Impuesto', dataIndex: 'impuesto', width: 90, align: 'right', render: (text) => Number(text).toFixed(2) },
          { title: 'Gastos', dataIndex: 'gasto', width: 90, align: 'right', render: (text) => Number(text).toFixed(2) },
          { title: 'Facturado', dataIndex: 'facturado', width: 90, align: 'right', render: (text) => Number(text).toFixed(2) },
          { title: 'Pagado', dataIndex: 'pagado', width: 90, align: 'right', render: (text) => Number(text).toFixed(2) },
          { title: 'Pendiente', dataIndex: 'pendiente', width: 90, align: 'right', render: (text) => Number(text).toFixed(2) },
          { title: 'Prima Renovación', dataIndex: 'primaCotizada', width: 100, align: 'right', 
           render: (text) => (
              <Tag color='green'>
                {Number(text).toFixed(2)}
              </Tag>
            )
          },
          { title: 'Recibo', dataIndex: 'recibo', width: 110, align: 'center' },
          { title: '% Pagado', dataIndex: 'porcentajepagado', width: 90, align: 'right', render: (text) => Number(text).toFixed(2) },
          { title: '% Pendiente', dataIndex: 'porcentajependiente', width: 90, align: 'right', render: (text) => Number(text).toFixed(2) },
          { title: 'Siniestros', dataIndex: 'siniestros', width: 90, align: 'center' },
          {
            title: 'Visualizar',
            width: 90,
            align: 'center',
            render: (_, record) => (
              <Button
                type="link"
                size="small"
                icon={<NextIcon />}
                disabled={!(Number(record.newLifePolicyId || record.lifePolicyId) > 0)}
                onClick={() => onViewPolicy(record)}
              />
            )
          },
          { title: 'Estado Renovación', dataIndex: 'estadoRenovacion', width: 120, align: 'center',
           render: (text, record) => {
               // MSN-000323: the policy being renewed is cancelled
               const cancelled = Number(record && record.polizaCancelada) === 1;
               const cancelledTitle = cancelled
                 ? `Póliza cancelada desde el ${renderDate(record.fechaCancelacion)}: la renovación no puede realizarse.`
                 : '';
               if (text === "Renovada" && cancelled)
                return (
                  <span>
                    <Tag color="green">{text}</Tag>
                    <Tooltip title={`La póliza anterior está cancelada desde el ${renderDate(record.fechaCancelacion)} y esta renovación está emitida: revísela.`}>
                      <Tag color="#cf1322">Póliza anterior cancelada</Tag>
                    </Tooltip>
                  </span>
                );
               if (text === "Renovada")
                return (
                  <Tag color="green">
                    {text}
                  </Tag>
                );              
              else if (cancelled)
                return (
                  <Tooltip title={cancelledTitle}>
                    <Tag color="#cf1322">{text}</Tag>
                  </Tooltip>
                );
              else
                return (
                  <Tag color="red">
                    {text}
                  </Tag>
                );
            
              return text;
              }
          },
          { title: 'Fecha de Ingreso', dataIndex: 'fechaIngreso', width: 120, align: 'center', render: renderDate },
          { title: 'Fecha de Emisión', dataIndex: 'fechaEmision', width: 120, align: 'center', render: renderDate }
        ], [onViewPolicy]);

        return (
          <div className="renovacion-view renovacion-detail-table">
            <Table
            rowSelection={rowSelection}
            columns={columns}
            dataSource={tableData}
            loading={loading}
            onChange={handleTableChange}
            size="small" // Para que se parezca más a la densidad de la imagen
            pagination={{
                current: pagination && pagination.current ? pagination.current : 1,
                pageSize: pagination && pagination.pageSize ? pagination.pageSize : 25,
                total: total,
                showSizeChanger: true,
                showQuickJumper: true,
                pageSizeOptions: ['10','25','50', '100' , '200'],
                defaultPageSize: 25,
                showTotal: (value, range) => `Mostrando ${range[0]}-${range[1]} de ${total}`
            }}
            // CLAVE PARA RESPONSIVE: Permite scroll horizontal en pantallas pequeñas
            scroll={{ x: 'max-content', y: 800 }}
            bordered
            rowKey='lifePolicyId'              
            />
          </div>
        );
    };

    const TabContent3 = ({loteId, wfId,tableData, loadDataLoteDetalle, searchTotal, handleTableChange, 
                           loading, processActive, processType, handleRefresh, percent, handleCalculate, handleRenew, selectedRowDetailKeys, onSelectChange, pagination,
                          handleViewResults, onViewPolicy, onExport, exportLoading, cancelledSummary, handleRemove}) => {

         const onRowSelection = {
          selectedRowDetailKeys,
          onChange: onSelectChange,
          getCheckboxProps: (record) => ({
              //disabled: record.renovar == "No", 
              // MSN-000323: a cancelled policy cannot be quoted or renewed
              disabled: Number(record.polizaCancelada) === 1 && record.estadoRenovacion !== 'Renovada',
              name: record.lifePolicyId, 
          }),
        };    
      
        return (
            <div className="renovacion-tab-content renovacion-detail-content" style={{ padding: '20px', backgroundColor: '#fff' }}>
              {/* 2. Barra de Herramientas Reutilizable */}
                <ActionToolbarDetail
                  loading={loading}
                  processActive={processActive}
                  processType={processType}
                  onCalculate={handleCalculate}
                  onRenew={handleRenew}
                  onRefresh={handleRefresh}
                  onExport={onExport}
                  exportLoading={exportLoading}
                  onViewResults={handleViewResults}
                  onRemove={handleRemove}
                  percent={percent}
                  loteId={loteId}
                />
              {Number(cancelledSummary && cancelledSummary.canceladas) > 0 && (
                <Alert
                  style={{ marginTop: '16px' }}
                  type="error"
                  showIcon
                  message={`Pólizas canceladas en este lote: ${cancelledSummary.canceladas}`}
                  description={
                    'La renovación de una póliza cancelada no puede realizarse: no se cotiza ni se emite y no se puede seleccionar (estado «Cancelada»).' +
                    (Number(cancelledSummary.canceladasRenovadas) > 0
                      ? ` ${cancelledSummary.canceladasRenovadas} de ellas ya tenía la renovación emitida (marca «Póliza anterior cancelada»): revísela(s).`
                      : '')
                  }
                />
              )}
              <div style={{ marginTop: '20px' }}>
               
                  {/* 3. Tabla de Datos Reutilizable */}
                  <LoteDetalleTable 
                      tableData ={tableData} 
                      searchTotal={searchTotal} 
                      pagination={pagination}
                      handleTableChange={handleTableChange}
                      rowSelection={onRowSelection}
                      total={searchTotal}
                      loading={loading}
                      onViewPolicy={onViewPolicy}
                  />
              </div>
            </div>
        );
    };

    /********************************************/
    //Modal Form
    /********************************************/

    function evalInContext (js, context){
        return function () {
            return eval(js)
        }.call(context);
    };

    function showError(error){
        const description = error.message || error || 'Unknown error';
        notification.error({message:'Error', description })
    }

    function ModalForm({ modalFormId, modalFormVisible, processId, onCancel, onReload }) {
          
          const [ form, setForm ] = useState(null);
          const [ loading, setLoading ] = useState(false);
          const [ processing, setProcessing ] = useState(false);
        
          async function onSubmitForm(){
              try {
                  const modalForm = document.getElementById('fb-render-view9');
                  modalForm.checkValidity();
                  if(!modalForm.reportValidity()){
                      showError('Please fill in all required fields.');
                      return;
                  }
                  const formData = Object.fromEntries(new FormData(modalForm));
                  const jValues = JSON.parse(form.json);
                  Object.keys(formData).forEach( key =>{
                      let index = jValues.findIndex(item => item.name == key);
                      if(index >= 0)
                          jValues[index].userData = [ formData[key]];
                  });
                  setProcessing(true)
                  const GotoStep = await exe('GotoStep',{ estado:'_next', procesoId: processId, userValues: JSON.stringify(jValues) });
                  if(!GotoStep.ok) throw GotoStep.msg;
                  showSuccess(GotoStep.msg);
                  setData(prev => ({...prev, modalFormVisible: false, modalFormId: null }));
                  onReload();
              } catch (error) {
                  showError(error)
              } finally{
                  setProcessing(false)
              }
          }
      
          useEffect(()=>{
              if(!modalFormId) return;
              $('#fb-render-view9').empty();
              setLoading(true)
              exe('GetForms', { filter: `id=${ modalFormId }` }).then( GetForms => {
                  if(!GetForms.ok) return Promise.reject(GetForms.msg);
                  setForm(GetForms.outData.pop());
                  return Promise.resolve();
              }).catch(error => showError(error))
              .finally(()=> setLoading(false));
          },[modalFormId]);
      
          useEffect(()=>{
            const renderedForm = document.getElementById('fb-render-view9');
            if(renderedForm) renderedForm.innerHTML = '';
            if(!form) return;
            $(renderedForm).formRender({ formData: form.json });
            evalInContext(form.logic);
          },[ form ])
  
          return <Modal title={t('Workflow Form')} open={ modalFormVisible } onCancel={ onCancel } onOk={ onSubmitForm }>
              { loading && <Skeleton active/> }
              <Spin spinning={ processing }>
                  <form id='fb-render-view9'></form>
              </Spin>
          </Modal>
      }

    //Sección final

    const RenovacionMainView = () => {
      const [wfId, setWfId] = useState(0);
      const [tableDataBatch, setTableDataBatch] = useState([]);
      const [tableDataDetail, setTableDataDetail] = useState([]);
      const [loadingBatch, setLoadingBatch] = useState(false);
      const [paginationBatch, setPaginationBatch] = useState({ current: 1, pageSize: 25, total: 0 }); 
      const [paginationDetail, setPaginationDetail] = useState({ current: 1, pageSize: 15, total: 0 }); 
      const [paginationResults, setPaginationResults] = useState({ current: 1, pageSize: 25, total: 0 });
      const [searchTotalBatch, setSearchTotalBatch] = useState(0);
      const [searchTotalDetail, setSearchTotalDetail] = useState(0);
      const [searchTotalResults, setSearchTotalResults] = useState(0);
      const [activeTab, setActiveTab] = useState("1");      
      const [loteId, setLoteId] = useState(0);
      const [percent, setPercent] = useState(0);
      const [intervalId, setIntervalId] = useState(null);
      const [processActive, setProcessActive] = useState(false);
      const [processBatchId, setProcessBatchId] = useState(0);
      const [processType, setProcessType] = useState('');
      const intervaloTiempo= 2;
      const [selectedRowDetailKeys, setSelectedRowDetailKeys] = useState([]);
      const [tableDataResults, setTableDataResults] = useState([]);
      const [loadingResults, setLoadingResults] = useState(false);
      const [resultsModalVisible, setResultsModalVisible] = useState(false);
      const [exportDetailLoading, setExportDetailLoading] = useState(false);
      const [cancelledDetail, setCancelledDetail] = useState({ canceladas: 0, canceladasRenovadas: 0 });

      useEffect(() => {
        // A detail selection belongs only to the currently opened renewal batch.
        setSelectedRowDetailKeys([]);
        setTableDataDetail([]);
        setCancelledDetail({ canceladas: 0, canceladasRenovadas: 0 });
        setSearchTotalDetail(0);
        setPaginationDetail({ current: 1, pageSize: 15, total: 0 });
      }, [loteId]);
          
      const [modalState, setModalState] = useState({
        modalFormVisible: false,
        modalFormId: null,
        processId: null
      });

      useEffect(() => {
        const params = {
            pagination: paginationBatch,
            loading: true,
            total: 0,
            data: tableDataBatch,
        };
        //load(params);
        loadDataBatch(params.pagination);
      }, []);

      const handleSearchBatch = () => {
        
          const newPagination = { ...paginationBatch, current: 1 };
          setPaginationBatch(newPagination);
          const params = {
              pagination: newPagination,
              loading: true,
              total: 0,
              data: tableDataBatch,
          };
          loadDataBatch(params.pagination);
      };

      const handleTableChangeBatch = (newPagination) => {
          const nextPagination = {
              current: Number(newPagination && newPagination.current) > 0
                  ? Number(newPagination.current)
                  : 1,
              pageSize: Number(newPagination && newPagination.pageSize) > 0
                  ? Number(newPagination.pageSize)
                  : 25,
              total: searchTotalBatch
          };

          setPaginationBatch(nextPagination);
          loadDataBatch(nextPagination);
      }

      /* ************************ */
      // Detalle del lote - Inicio
      /* ************************ */

      const handleViewDetail = (loteId, wfIdParam) => {
        try {
          if (intervalId) {
            clearInterval(intervalId);
          }
          setIntervalId(null);
          setProcessActive(false);
          setProcessBatchId(0);
          setProcessType('');
          setPercent(0);
          setSelectedRowDetailKeys([]);
          setTableDataDetail([]);
          setSearchTotalDetail(0);
          setCancelledDetail({ canceladas: 0, canceladasRenovadas: 0 });

          setPaginationDetail({ current: 1, pageSize: 25, total: 0 });
          setLoteId(loteId);
          setWfId(wfIdParam);
        
          const initialDetailPagination = { current: 1, pageSize: 25, total: 0 };
          const params = {
              pagination: initialDetailPagination,
              loading: true,
              data: tableDataDetail,
              loteId: loteId,
          };
          loadDataLoteDetalle(params);
          setActiveTab("3");

        } catch (error) {
          console.log(error);
        }
      }

      const handleTableChangeDetail = (newPagination) => {

          setPaginationDetail(newPagination);
        
          const params = {
              pagination: newPagination,
              loading: true,
              data: tableDataDetail,
              loteId: loteId,
          };
          loadDataLoteDetalle(params);
      }

      const handleRefreshDetail = () => {

          const paginacion = paginationDetail;
          const params = {
              pagination: paginacion,
              loading: true,
              data: tableDataDetail,
              loteId: loteId,
          };
          loadDataLoteDetalle(params);
      }

      const ensureDetailExcelLibrary = () => {
          if (typeof XLSX !== 'undefined') {
              return Promise.resolve(true);
          }

          return exe('ExeChain', {
              chain: 'cmdLoadLibrariesGroupedBordereau',
              context: '{}'
          }).then(response => {
              const libraries = response && response.outData ? response.outData : {};
              const xlsxLibrary = libraries.XLSX || libraries.xlsx || libraries.xlsxJs;

              if (typeof xlsxLibrary === 'string') {
                  eval(xlsxLibrary);
              } else if (xlsxLibrary) {
                  window.XLSX = xlsxLibrary;
              }

              return typeof XLSX !== 'undefined';
          });
      };

      const handleExportDetail = () => {
          if (!loteId) {
              notification.warning({
                  message: 'Advertencia',
                  description: 'Debe seleccionar un lote antes de exportar.'
              });
              return;
          }

          setExportDetailLoading(true);
          const requestedSize = Number(searchTotalDetail) > 0 ? Number(searchTotalDetail) : 10000;
          const context = `{ loteId: ${loteId}, currentPage:1, pageSize:${requestedSize} }`;

          const loadExportErrors = (exportProcessType) => {
              const errorContext = `{ loteId: ${loteId}, processType:'${exportProcessType}', currentPage:1, pageSize:${requestedSize} }`;

              return exe('ExeChain', {
                  chain: 'cmdResultRenewQuoteBatchList',
                  context: errorContext
              }).then(errorResponse => {
                  if (!errorResponse || errorResponse.ok === false) {
                      return [];
                  }

                  const errorResult = errorResponse.outData || {};
                  return Array.isArray(errorResult.data)
                      ? errorResult.data
                      : (Array.isArray(errorResult) ? errorResult : []);
              });
          };

          const normalizeExportMatchValue = (value) => String(value === null || value === undefined ? '' : value)
              .trim()
              .toLowerCase();

          const getExportRowErrors = (row, errorRows) => {
              const rowKeys = [
                  row && row.lifePolicyId,
                  row && row.newLifePolicyId,
                  row && row.poliza
              ]
                  .map(normalizeExportMatchValue)
                  .filter(value => value !== '');

              return errorRows
                  .filter(errorRow => {
                      const errorKey = normalizeExportMatchValue(errorRow && errorRow.Poliza);
                      return errorKey !== '' && rowKeys.indexOf(errorKey) >= 0;
                  })
                  .map(errorRow => String(errorRow && errorRow.Mensaje ? errorRow.Mensaje : '').trim())
                  .filter(message => message !== '')
                  .filter((message, index, messages) => messages.indexOf(message) === index)
                  .join(' | ');
          };

          exe('ExeChain', {
              chain: 'cmdPaginationBatchDetail',
              context: context
          })
          .then(response => {
              const result = response && response.outData ? response.outData : {};
              const rows = Array.isArray(result.data)
                  ? result.data
                  : (Array.isArray(result) ? result : []);

              if (!response || !response.ok) {
                  throw new Error(response && response.msg ? response.msg : 'No fue posible exportar el detalle del lote.');
              }

              if (!rows.length) {
                  notification.info({
                      message: 'Información',
                      description: 'No existen registros para exportar.'
                  });
                  return Promise.resolve();
              }

              return Promise.all([
                  loadExportErrors('quotation'),
                  loadExportErrors('issuance')
              ]).then(errorResults => {
                  const exportErrors = (errorResults[0] || []).concat(errorResults[1] || []);

                  return ensureDetailExcelLibrary().then(excelAvailable => {
                  if (!excelAvailable) {
                      throw new Error('La exportación a Excel no está disponible.');
                  }

                  const exportRows = rows.map(row => ({
                      'Número de lote': row.loteId || loteId || '',
                      'Id Póliza': row.newLifePolicyId || row.lifePolicyId || '',
                      'Póliza': row.poliza || '',
                      'Producto': row.producto || '',
                      'Inicia': renderDate(row.inicio),
                      'Vence': renderDate(row.vence),
                      'Prima Pura': Number(row.prima || 0).toFixed(2),
                      'Recargo': Number(row.recargo || 0).toFixed(2),
                      'Descuento': Number(row.descuento || 0).toFixed(2),
                      'Prima Bruta': Number(row.primaNeta || 0).toFixed(2),
                      'Impuesto': Number(row.impuesto || 0).toFixed(2),
                      'Gastos': Number(row.gasto || 0).toFixed(2),
                      'Facturado': Number(row.facturado || 0).toFixed(2),
                      'Pagado': Number(row.pagado || 0).toFixed(2),
                      'Pendiente': Number(row.pendiente || 0).toFixed(2),
                      'Prima Renovación': Number(row.primaCotizada || 0).toFixed(2),
                      'Recibo': row.recibo || '',
                      '% Pagado': Number(row.porcentajepagado || 0).toFixed(2),
                      '% Pendiente': Number(row.porcentajependiente || 0).toFixed(2),
                      'Siniestros': row.siniestros || '',
                      'Estado Renovación': row.estadoRenovacion || '',
                      'Fecha de Ingreso': renderDate(row.fechaIngreso),
                      'Fecha de Emisión': renderDate(row.fechaEmision),
                      'Errores': getExportRowErrors(row, exportErrors)
                  }));

                  const workbook = XLSX.utils.book_new();
                  const worksheet = XLSX.utils.json_to_sheet(exportRows);
                  XLSX.utils.book_append_sheet(workbook, worksheet, 'Detalle de Lote');
                  XLSX.writeFile(workbook, `detalle-lote-renovacion-${loteId}-${Date.now()}.xlsx`);
                  });
              });
          })
          .catch(error => {
              notification.error({
                  message: 'Error',
                  description: error && error.message ? error.message : String(error)
              });
          })
          .finally(() => setExportDetailLoading(false));
      };

      const handleViewPolicy = (record) => {
          const policyId = Number(record && (record.newLifePolicyId || record.lifePolicyId) || 0);

          if (!policyId) {
              notification.warning({
                  message: 'Visualizar póliza',
                  description: 'No se encontró un id válido para la póliza.',
                  duration: 5
              });
              return;
          }

          window.location.hash = `#/lifePolicy/${policyId}`;
      }

      const handleViewResults = () => {

          if (!loteId) {
            notification.warning({
              message: 'Advertencia',
              description: 'Debe seleccionar un lote primero.',
              duration: 5
            });
            return;
          }

          const newPagination = { current: 1, pageSize: paginationResults.pageSize || 25, total: 0 };
          setPaginationResults(newPagination);
          setResultsModalVisible(true);
          loadResultRenewQuoteBatchList({
              pagination: newPagination,
              loading: true,
              loteId: loteId,
              processBatchId: processBatchId,
              processType: processType
          });
      }

      const handleCloseResults = () => {
          setResultsModalVisible(false);
      }

      const handleTableChangeResults = (newPagination) => {

          setPaginationResults(newPagination);

          loadResultRenewQuoteBatchList({
              pagination: newPagination,
              loading: true,
              loteId: loteId,
              processBatchId: processBatchId,
              processType: processType
          });
      }

      const loadResultRenewQuoteBatchList = (params = {}) => {

        if (!params.loteId) {
          return;
        }

        setLoadingResults(params.loading);

        const processContext = Number(params.processBatchId || 0) > 0
          ? `, processBatchId:${Number(params.processBatchId)}${params.processType ? `, processType:'${params.processType}'` : ''}`
          : '';
        const context = `{ loteId: ${params.loteId}${processContext}, currentPage:${params.pagination.current}, pageSize:${params.pagination.pageSize}}`;

        exe("ExeChain",{
            chain: "cmdResultRenewQuoteBatchList",
            context: context
        })
        .then(r => {
          const response = Array.isArray(r) ? (r[0] || {}) : r;

          if (response.ok) {

              const outData = response.outData || {};
              const resultData = Array.isArray(outData.data)
                ? outData.data
                : (Array.isArray(outData) ? outData : []);
              const resultTotal = Number(outData.total || response.total || resultData.length || 0);

              setSearchTotalResults(resultTotal);
              setTableDataResults(resultData);
              setPaginationResults({ ...params.pagination, total: resultTotal });

          } else {
              notification.error({ message: 'Error', description: response.msg, duration: 10 });
          }
        })
        .catch(error => {
          notification.error({ message: 'Error', description: error.toString(), duration: 10 });
        })
        .finally(() => {
          setLoadingResults(false);
        });

      }

      //Default data to review only first element
      const showErrors = (params = {}) => {
        const processContext = Number(params.processBatchId || 0) > 0
          ? `, processBatchId:${Number(params.processBatchId)}${params.processType ? `, processType:'${params.processType}'` : ''}`
          : '';
        const context = `{ loteId: ${params.loteId}${processContext}, currentPage:1, pageSize:1}`;

        return exe("ExeChain",{
            chain: "cmdResultRenewQuoteBatchList",
            context: context
        })
        .then(r => {
          const response = Array.isArray(r) ? (r[0] || {}) : r;
          if (!response || response.ok === false) {
            throw new Error(response && response.msg
              ? response.msg
              : 'No fue posible consultar los resultados del proceso.');
          }

          const outData = response.outData || {};
          const resultData = Array.isArray(outData.data)
            ? outData.data
            : (Array.isArray(outData) ? outData : []);
          const resultTotal = Number(outData.total || response.total || resultData.length || 0);

          if (response.ok && resultTotal > 0) {
            const processName = params.processType === 'issuance' ? 'emisión' : 'cotización';
            showBatchNotification('warning', {
              message: `Errores en el proceso de ${processName}`,
              description: `Se registraron errores relacionados al proceso de ${processName}; haga clic en Ver Errores para verificar más detalles.`,
              duration: 7
            });
            const errorPagination = { current: 1, pageSize: paginationResults.pageSize || 25, total: resultTotal };
            setPaginationResults(errorPagination);
            setResultsModalVisible(true);
            loadResultRenewQuoteBatchList({
              pagination: errorPagination,
              loading: true,
              loteId: params.loteId,
              processBatchId: params.processBatchId,
              processType: params.processType
            });
            return true;
          }

          return false;

        })
        .catch(error => {
          showBatchNotification('error', {
            message: 'Error',
            description: error && error.message ? error.message : String(error),
            duration: 10
          });
          return null;
        })
        .finally(() => {
          setLoadingResults(false);
        });
      }      

      const loadDataLoteDetalle =(params = {}) => {

        setLoadingBatch(params.loading);
        
        if(!params.loteId){
          return;
        }

        const context = `{ loteId: ${params.loteId}, currentPage:${params.pagination.current}, pageSize:${params.pagination.pageSize}}`;

        exe("ExeChain",{
            chain: "cmdPaginationBatchDetail",
            context: context
        })
        .then(r => {
          if( r.ok){
              const outData = r.outData || {};
              const polizaPaginada = Array.isArray(outData.data) ? outData.data : [];
              const total = Number(outData.total || r.total || 0);

              setSearchTotalDetail(total);
              setTableDataDetail(polizaPaginada);
              setPaginationDetail({ ...params.pagination, total: total });
              setCancelledDetail({
                canceladas: Number(outData.canceladas || 0),
                canceladasRenovadas: Number(outData.canceladasRenovadas || 0)
              });
            
          } else{
              notification.error({ message: 'Error', description: r.msg, duration: 10 });
          }
          setLoadingBatch(false);
        })

      }

      // Aquí podrías manejar el estado de los datos filtrados
      const onSelectChange = (newSelectedRowKeys) => {
        console.log('selectedRowKeys changed: ', newSelectedRowKeys);
        setSelectedRowDetailKeys(newSelectedRowKeys);
      };  

      const getAnniversariesForQuote = (mode) => {
        return exe('LoadEntity', {
          entity: 'Batch',
          fields: 'jData',
          filter: `id = ${loteId}`
        }).then(result => {
          if (!result || !result.ok || !result.outData) {
            throw new Error(result && result.msg ? result.msg : 'No fue posible cargar el detalle completo del lote.');
          }

          let rows = [];
          try {
            rows = JSON.parse(result.outData.jData || '[]');
          } catch (error) {
            throw new Error('El detalle del lote no contiene un JSON válido.');
          }

          if (!Array.isArray(rows)) {
            throw new Error('El detalle del lote no tiene una estructura válida.');
          }

          const selectedIds = (selectedRowDetailKeys || []).map(value => String(value));
          const candidates = rows
            .filter(item => Array.isArray(item) && Number(item[2]) > 0)
            .map(item => {
              const sourcePolicyId = Number(item[2]);
              const offerColumn = typeof item[4] === 'boolean' ? 0 : Number(item[4] || 0);
              const firstColumn = Number(item[0] || 0);
              const offerPolicyId = offerColumn > 0
                ? offerColumn
                : (firstColumn > 0 && firstColumn !== sourcePolicyId ? firstColumn : sourcePolicyId);

              return {
                sourcePolicyId: sourcePolicyId,
                offerPolicyId: offerPolicyId
              };
            })
            .filter(item => mode === 'all'
              || selectedIds.indexOf(String(item.sourcePolicyId)) >= 0
              || selectedIds.indexOf(String(item.offerPolicyId)) >= 0);

          const offerIds = candidates
            .map(item => item.offerPolicyId)
            .filter((value, index, values) => value > 0 && values.indexOf(value) === index);

          if (!offerIds.length) {
            return { ids: [], cancelled: [] };
          }

          return exe('LoadEntities', {
            entity: 'LifePolicy',
            fields: 'id,activeDate',
            filter: 'id in (' + offerIds.join(',') + ')',
            noTracking: true
          }).then(policyResponse => {
            if (!policyResponse || policyResponse.ok === false) {
              throw new Error(policyResponse && policyResponse.msg
                ? policyResponse.msg
                : 'No fue posible validar el estado de las ofertas.');
            }

            const activeOfferIds = (Array.isArray(policyResponse.outData) ? policyResponse.outData : [])
              .filter(policy => policy && policy.activeDate !== null && policy.activeDate !== undefined && String(policy.activeDate).trim() !== '')
              .map(policy => Number(policy.id));

            // MSN-000323: the renewal of a cancelled policy is not quoted
            const pending = candidates.filter(item => activeOfferIds.indexOf(item.offerPolicyId) < 0);
            return loadCancelledPolicies(pending.map(item => item.sourcePolicyId)).then(cancelled => {
              const cancelledIds = cancelled.map(policy => Number(policy.id));
              return {
                ids: pending
                  .filter(item => cancelledIds.indexOf(item.sourcePolicyId) < 0)
                  .map(item => String(item.offerPolicyId))
                  .filter((value, index, values) => values.indexOf(value) === index),
                cancelled: cancelled
              };
            });
          });
        });
      };

      const showCancelledWarning = (title, cancelled, othersContinue) => {
        Modal.warning({
          title: title,
          width: 680,
          okText: 'Aceptar',
          content: (
            <div className="policy-renew-cancelled-result">
              {cancelled.map(policy => (
                <p key={policy.id} style={{ marginBottom: 6 }}>{cancelledPolicyLine(policy)}</p>
              ))}
              <p style={{ marginBottom: 0 }}>
                {othersContinue ? 'Esas pólizas quedan fuera; las demás continúan.' : 'No se procesó ninguna póliza.'}
              </p>
            </div>
          )
        });
      };

      const handleRenew = (mode) => {
        if (processActive) {
          return;
        }

        Modal.confirm({
          title: 'Renovar pólizas',
          content: mode === 'all'
            ? 'Se renovarán todas las pólizas pendientes del lote.'
            : 'Se renovarán las pólizas seleccionadas.',
          okText: 'Aceptar',
          cancelText: 'Cancelar',
          onOk: () => executeRenewalBatch(mode)
        });
      };

      async function executeRenewalBatch(mode) {
        setProcessActive(true);
        try {
          const pendingIssuanceBatch = await hasPendingRenewalIssuanceBatch(loteId);
          if (pendingIssuanceBatch) {
            throw new Error('Ya existe un lote de emisión activo para este lote de renovación. Espere a que finalice antes de crear otro.');
          }

          const pendingQuotationBatch = await hasPendingRenewalQuotationBatch(loteId);
          if (pendingQuotationBatch) {
            throw new Error('Ya existe un lote de cotización activo para este lote de renovación. Espere a que finalice antes de crear la emisión.');
          }

          const selection = await getRenewalPolicyIds(mode);
          const policyIds = selection.ids;
          if (selection.cancelled.length) {
            showCancelledWarning('Renovar', selection.cancelled, policyIds.length > 0);
          }
          if (!policyIds.length) {
            setProcessActive(false);
            if (!selection.cancelled.length) {
              notification.warning({ message: 'Renovar', description: 'No existen pólizas pendientes válidas para renovar.', duration: 5 });
            }
            return;
          }

          const userEmail = await getCurrentUserEmail();
          if (!userEmail) {
            throw new Error('No fue posible recuperar el correo del usuario actual.');
          }

          const importConfigId = await getRenewalIssuanceImportConfig();
          const rows = policyIds.map(policyId => [policyId, loteId, userEmail]);
          const batch = await createRenewalIssuanceBatch(rows, importConfigId);
          const batchId = Number(batch && batch.id || 0);

          if (batchId <= 0) {
            throw new Error('No se recibió un identificador válido para el lote de emisión.');
          }

          const execution = await exe('DoBatch', { batchId: batchId });
          if (!execution || execution.ok === false) {
            throw new Error(execution && execution.msg ? execution.msg : `No fue posible ejecutar el lote ${batchId}.`);
          }

          beginBatchProgress(batchId, 'issuance', userEmail);
          showBatchInfo({
            message: 'Lote de emisión',
            description: `Se inició la emisión de ${policyIds.length} póliza(s).`,
            duration: 5
          });
        } catch (error) {
          setProcessActive(false);
          const description = error && error.message ? error.message : String(error);
          const isRenewalWarning = /ya tiene una renov/i.test(description);
          (isRenewalWarning ? notification.warning : notification.error)({
            message: isRenewalWarning ? 'Advertencia' : 'Error',
            description: description,
            duration: 10
          });
        }
      }

      const getRenewalPolicyIds = (mode) => {
        return exe('LoadEntity', {
          entity: 'Batch',
          fields: 'jData',
          filter: `id = ${loteId}`
        }).then(result => {
          if (!result || !result.ok || !result.outData) {
            throw new Error(result && result.msg ? result.msg : 'No fue posible cargar el lote de renovación.');
          }

          let rows;
          try {
            rows = JSON.parse(result.outData.jData || '[]');
          } catch (error) {
            throw new Error('El lote de renovación contiene un JSON inválido.');
          }

          if (!Array.isArray(rows)) {
            throw new Error('El detalle del lote de renovación no tiene un formato válido.');
          }

          const selectedIds = (selectedRowDetailKeys || []).map(value => String(value));
          const candidates = rows
            .filter(row => Array.isArray(row) && Number(row[2]) > 0)
            .map(row => {
              const sourcePolicyId = Number(row[2]);
              const offerColumn = typeof row[4] === 'boolean' ? 0 : Number(row[4] || 0);
              const firstColumn = Number(row[0] || 0);
              const offerPolicyId = offerColumn > 0
                ? offerColumn
                : (firstColumn > 0 && firstColumn !== sourcePolicyId ? firstColumn : sourcePolicyId);

              return {
                sourcePolicyId: sourcePolicyId,
                offerPolicyId: offerPolicyId
              };
            })
            .filter(item => mode === 'all'
              || selectedIds.indexOf(String(item.sourcePolicyId)) >= 0
              || selectedIds.indexOf(String(item.offerPolicyId)) >= 0);

          const policyIds = candidates
            .map(item => item.offerPolicyId)
            .filter((value, index, values) => value > 0 && values.indexOf(value) === index);

          if (!policyIds.length) {
            return { ids: [], cancelled: [] };
          }

          return exe('LoadEntities', {
            entity: 'LifePolicy',
            fields: 'id,activeDate',
            filter: 'id in (' + policyIds.join(',') + ')',
            noTracking: true
          }).then(policyResponse => {
            if (!policyResponse || policyResponse.ok === false) {
              throw new Error(policyResponse && policyResponse.msg
                ? policyResponse.msg
                : 'No fue posible validar el estado de las pólizas de renovación.');
            }

            const policies = Array.isArray(policyResponse.outData) ? policyResponse.outData : [];
            const pendingIds = policies
              .filter(policy => policy && (policy.activeDate === null || policy.activeDate === undefined || String(policy.activeDate).trim() === ''))
              .map(policy => Number(policy.id))
              .filter((value, index, values) => value > 0 && values.indexOf(value) === index);

            // MSN-000323: the renewal of a cancelled policy does not enter the issuance batch
            const pending = candidates.filter(item => pendingIds.indexOf(item.offerPolicyId) >= 0);
            return loadCancelledPolicies(pending.map(item => item.sourcePolicyId)).then(cancelled => {
              const cancelledIds = cancelled.map(policy => Number(policy.id));
              const blockedOfferIds = pending
                .filter(item => cancelledIds.indexOf(item.sourcePolicyId) >= 0)
                .map(item => item.offerPolicyId);
              return {
                ids: pendingIds.filter(id => blockedOfferIds.indexOf(id) < 0),
                cancelled: cancelled
              };
            });
          });
        });
      };

      const getCurrentUserEmail = () => {
        return exe('GetCurrentUser').then(result => {
          const source = result && result.outData;
          const user = Array.isArray(source) ? source[0] : source;
          return String(user && (user.email || user.Email || user.userEmail) || '').trim();
        });
      };

      // MSN-000322: the selected policies' renewal offers that were not issued (pending or in error) are deleted and their
      // rows leave the batch; each policy is free to be renewed again or issued manually as an exception.
      const handleRemoveFromBatch = () => {
        if (processActive) {
          return;
        }
        if (!loteId) {
          notification.warning({ message: 'Eliminar del lote', description: 'Debe seleccionar un lote primero.', duration: 5 });
          return;
        }
        const policyIds = (selectedRowDetailKeys || []).map(id => Number(id)).filter(id => id > 0);
        if (!policyIds.length) {
          notification.warning({ message: 'Eliminar del lote', description: 'Debe seleccionar al menos una póliza.', duration: 5 });
          return;
        }

        Modal.confirm({
          title: 'Eliminar del lote',
          width: 560,
          content: `Se eliminarán del lote las ofertas de renovación no emitidas (pendientes o con error) de ${policyIds.length} póliza(s) seleccionada(s). Las renovaciones ya emitidas no se eliminan. ¿Desea continuar?`,
          okText: 'Eliminar',
          okType: 'danger',
          cancelText: 'Cancelar',
          onOk() {
            setLoadingBatch(true);
            return getCurrentUserEmail()
              .then(userEmail => exe('ExeChain', {
                chain: 'cmdRemoveRenewalOfferFromBatch',
                context: JSON.stringify({ loteId: loteId, policyIds: policyIds, userEmail: userEmail })
              }))
              .then(response => {
                if (!response || response.ok === false) {
                  throw new Error(response && response.msg ? String(response.msg).replace(/^@/, '') : 'No fue posible eliminar las pólizas del lote.');
                }
                const result = response.outData || {};
                const removed = Array.isArray(result.removed) ? result.removed : [];
                const refused = Array.isArray(result.refused) ? result.refused : [];
                const warnings = Array.isArray(result.warnings) ? result.warnings : [];
                const lines = refused.map(item => item.reason).concat(warnings);
                const notify = removed.length ? (lines.length ? notification.warning : notification.success) : notification.error;
                notify({
                  message: 'Eliminar del lote',
                  description: (
                    <div className="policy-renew-remove-result">
                      <p style={{ marginBottom: 6 }}>
                        {removed.length
                          ? `Se eliminaron del lote ${removed.length} oferta(s): ${removed.map(item => item.sourceCode || item.sourcePolicyId).join(', ')}.`
                          : 'No se eliminó ninguna oferta del lote.'}
                      </p>
                      {lines.map((line, index) => <p key={index} style={{ marginBottom: 6 }}>{line}</p>)}
                    </div>
                  ),
                  duration: lines.length ? 0 : 6
                });
                // Removed rows leave the table; the refused ones stay selected, as the table still shows them checked.
                const refusedIds = refused.map(item => Number(item.sourcePolicyId));
                setSelectedRowDetailKeys((selectedRowDetailKeys || []).filter(key => refusedIds.indexOf(Number(key)) >= 0));
                handleRefreshDetail();
                handleSearchBatch();
              })
              .catch(error => {
                notification.error({ message: 'Eliminar del lote', description: error && error.message ? error.message : String(error), duration: 0 });
              })
              .finally(() => setLoadingBatch(false));
          }
        });
      };

      const getRenewalIssuanceImportConfig = () => {
        return exe('RepoImportConfig', {
          operation: 'GET',
          filter: "name = 'RenewalPolicyIssuance'"
        }).then(result => {
          if (!result || result.ok === false) {
            throw new Error(result && result.msg ? result.msg : 'No fue posible recuperar la configuración de emisión.');
          }

          const records = Array.isArray(result.outData) ? result.outData : [];
          const config = records[0] || null;
          const configId = Number(config && (config.id || config.Id) || 0);
          if (configId <= 0) {
            throw new Error('No existe la configuración de importación RenewalPolicyIssuance.');
          }

          return configId;
        });
      };

      const hasPendingRenewalIssuanceBatch = (renewalBatchId) => {
        const id = Number(renewalBatchId || 0);
        if (id <= 0) {
          return Promise.resolve(false);
        }

        const sql = `
          SELECT COUNT(1) AS cantidad
          FROM [Batch] b
          JOIN [ImportConfig] ic ON b.importConfigId = ic.id
          WHERE (ic.[name] = 'RenewalPolicyIssuance' OR ic.[category] = 'RenewalPolicyIssuance')
            AND ISNULL(b.[status], 'PENDING') = 'PENDING'
            AND b.[name] LIKE N'RENEWALISSUANCE-%-${id}';`;

        return exe('DoQuery', { sql: sql }).then(result => {
          if (!result || result.ok === false) {
            throw new Error(result && result.msg ? result.msg : 'No fue posible validar los lotes de emisión activos.');
          }

          const rows = Array.isArray(result.outData) ? result.outData : [];
          return rows.length > 0 && Number(rows[0].cantidad || 0) > 0;
        });
      };

      const hasPendingRenewalQuotationBatch = (renewalBatchId) => {
        const id = Number(renewalBatchId || 0);
        if (id <= 0) {
          return Promise.resolve(false);
        }

        const sql = `
          SELECT COUNT(1) AS cantidad
          FROM [Batch] b
          JOIN [ImportConfig] ic ON b.importConfigId = ic.id
          WHERE ic.[category] = 'ANNIVERSARYLOTEVIEWQUOTE'
            AND ISNULL(b.[status], 'PENDING') = 'PENDING'
            AND b.[name] LIKE N'QUOTELOTE-%-${id}';`;

        return exe('DoQuery', { sql: sql }).then(result => {
          if (!result || result.ok === false) {
            throw new Error(result && result.msg ? result.msg : 'No fue posible validar los lotes de cotización activos.');
          }

          const rows = Array.isArray(result.outData) ? result.outData : [];
          return rows.length > 0 && Number(rows[0].cantidad || 0) > 0;
        });
      };

      const createRenewalIssuanceBatch = (rows, importConfigId) => {
        return exe('RepoBatch', {
          operation: 'ADD',
          entity: {
            importConfigId: importConfigId,
            jData: JSON.stringify(rows),
            name: `RENEWALISSUANCE-${formatDate(new Date())}-${loteId}`,
            processingType: 0,
            records: rows.length
          }
        }).then(result => {
          if (!result || result.ok === false) {
            throw new Error(result && result.msg ? result.msg : 'No fue posible crear el lote de emisión.');
          }

          const record = Array.isArray(result.outData) ? result.outData[0] : result.outData;
          return record || null;
        });
      };

      const handleCalculate = (mode) => {
        try {

            if (!wfId) {
              notification.error({ message: 'Error', description: 'No se encontró proceso del lote.', duration: 5 });
              return;
            }

            if (mode !== 'all' && (!selectedRowDetailKeys || selectedRowDetailKeys.length === 0)) {
              notification.warning({ message: 'Cotizar', description: 'Debe seleccionar al menos una póliza.', duration: 5 });
              return;
            }

            getAnniversariesForQuote(mode).then(selection => {
              const anniversaries = selection.ids;
              if (selection.cancelled.length) {
                showCancelledWarning('Cotizar', selection.cancelled, anniversaries.length > 0);
              }
              if (!anniversaries || anniversaries.length === 0) {
                if (!selection.cancelled.length) {
                  notification.warning({ message: 'Cotizar', description: 'No existen pólizas válidas para cotizar.', duration: 5 });
                }
                return;
              }

              setProcessActive(true);

              // Quoting remains available after the batch is renewed.
              // The renewal status validation is kept for exclusion only.
              //exe("GotoStep",{procesoId: wfId,estado: "_next",userValues: "{}",isNonInterruptingEvent: false,process: null}); // avanza el estado del wf
          
                exe("ExeChain",{
                    chain: "cmdGeneraLoteCotizacionAniversario",
                    context: `{ loteId: ${loteId}, anniversaries: '${JSON.stringify(anniversaries)}' }`
                }).then(x => {
                  const resultado = x && x.outData ? x.outData : x;
                  if (!resultado || !resultado.ok) {
                    setProcessActive(false);
                    notification.error({
                      message: 'Cotizar',
                      description: resultado && resultado.msg
                        ? resultado.msg
                        : 'No fue posible generar el lote de cotización.',
                      duration: 8
                    });
                    return;
                  }

                  const idLoteQuote = Number(resultado.idLoteQuote || 0);
                  if (idLoteQuote <= 0) {
                    throw new Error('No se recibió un lote válido de cotización.');
                  }

                  return exe("DoBatch", { batchId: idLoteQuote })
                    .then(execution => {
                      if (!execution || execution.ok === false) {
                        throw new Error(execution && execution.msg
                          ? execution.msg
                          : `No fue posible programar el lote de cotización ${idLoteQuote}.`);
                      }

                      return getCurrentUserEmail().then(userEmail => {
                        beginBatchProgress(idLoteQuote, 'quotation');
                        const quotationMessage = resultado.msg || x.msg || 'Lote de tarificación iniciado correctamente.';
                        showBatchInfo({
                          message: 'Lote de tarificación',
                          description: quotationMessage,
                          duration: 3
                        });
                      });
                      const quotationMessage = resultado.msg || x.msg || 'Lote de tarificación iniciado correctamente.';
                      showBatchInfo({
                        message: 'Lote de tarificación',
                        description: quotationMessage,
                        duration: 3
                      });
                    });
                })
                .catch(error => {
                  setProcessActive(false);
                  throw error;
                });
              /*
              }
              else
                notification.error({ message: 'Lote renovado', description: 'El lote ya ha sido renovado, no puede cotizar pólizas', duration: 5 });
              });
              */
            }).catch(error => {
              setProcessActive(false);
              notification.error({ message: 'Error', description: error.toString(), duration: 10 });
            });
          
        } catch (error) {
          notification.error({ message: 'Error', description: error.toString(), duration: 10 });
        }        
      };

      /*
      const handleExclude = () => {
       try {

         if(!selectedRowDetailKeys || selectedRowDetailKeys.length === 0) {
           notification.error({ message: 'Advertencia', description: 'Debe seleccionar una póliza primero', duration: 5 });
           return;
         }

         dameEstadoLote().then(status => {
            if(status != "FINISHED"){
              ExcluyePolizas();
            }
            else
              notification.error({ message: 'Lote renovado', description: 'El lote ya ha sido renovado, no puede excluir pólizas', duration: 5 });
         });

        } catch (error) {
          notification.error({ message: 'Error', description: error.toString(), duration: 10 });
        }  
      }
      
      function ExcluyePolizas() {
        const idAExcluir = selectedRowDetailKeys.map(x => `'${x}'`).join(',');

        const sql = `UPDATE b
                      SET jData = (
                          SELECT
                              JSON_QUERY(
                                  '[' + STRING_AGG(
                                      CASE
                                          WHEN JSON_VALUE(j.[value], '$[2]') IN (${idAExcluir})
                                              THEN JSON_MODIFY(j.[value], '$[3]', 'No')
                                          ELSE j.[value]
                                      END,
                                      ','
                                  ) + ']'
                              )
                          FROM OPENJSON(b.jData) j
                      )
                      FROM Batch b
                      WHERE b.id = ${loteId};`

        exe("DoQuery",{ sql: sql}).then(x => {
          notification.info({ message: "Exclusión de pólizas", description: "Pólizas excluídas satisfactoriamente.", duration: 5 });
          handleRefreshDetail();
        });
        
      }

      */

      /*
      const handleGenerateExcludedBatch = () => {
        try {

          setLoadingBatch(true);

          if (!loteId) {
            notification.warning({
              message: 'Advertencia',
              description: 'No se encontró lote, asegúrese de seleccionar uno primero.',
              duration: 5
            });
            return;
          }

          // obtener lote actual
          exe("LoadEntity", {
            entity: "Batch",
            fields: "id,jData,name",
            filter: `id=${loteId}`
          }).then(batchResult => {

            if (!batchResult.ok || !batchResult.outData) {
              notification.error({
                message: 'Error',
                description: 'No se pudo recuperar el lote, contacte a sistemas.',
                duration: 5
              });
              return;
            }

            const batch = batchResult.outData;

            let jData = [];

            try {
              jData = JSON.parse(batch.jData || "[]");
            } catch(ex1) {
              jData = [];
            }

            // registros renovar = No
            const excludedRecords = jData.filter(x => x[3] === "No");

            if (excludedRecords.length === 0) {
              notification.warning({
                message: 'Sin registros',
                description: 'No existen registros excluidos en el lote actual.',
                duration: 5
              });
              return;
            }

            const nombreLote = `LOTE-EXCLUIDOS-${loteId}-${formatDate(new Date())}`;

            // crear nuevo lote
            exe('RepoBatch', {
              entity: {
                importConfigId: 64,
                jData: JSON.stringify(excludedRecords),
                name: nombreLote,
                processingType: 0,
                records: excludedRecords.length
              },
              operation: 'ADD'
            }).then(newBatch => {

              if (!newBatch.ok) {
                notification.error({
                  message: 'Error',
                  description: 'No se pudo crear el lote, contacte a sistemas.',
                  duration: 5
                });
                return;
              }

              const { id, name } = newBatch.outData[0];

              // renombrar lote
              exe('SetField', {
                entity: 'Batch',
                entityId: id,
                fieldValue: `[name]='${name}-${id}'`
              }).then(r => {

                notification.success({
                  message: 'Lote generado',
                  description: `Se creó el lote ${id}:${name} con ${excludedRecords.length} registros.`,
                  duration: 8
                });

                excluyeRegistrosNoRenovados(loteId).then(res => {
                  if(!res.ok){
                    notification.error({
                      message: 'Error',
                      description: 'Error moviendo los registros no renovados del lote anterior.',
                      duration: 5
                    });
                  }
                  refrescarLoteDeExcluidos(id, loteId);
                });                

              });
              
            });
            
          });                    

        } catch (error) {

          notification.error({
            message: 'Error',
            description: error.toString(),
            duration: 10
          });

        }
        finally {
          setLoadingBatch(false);
        }
      };

      function excluyeRegistrosNoRenovados(loteId){

        const query = `
        UPDATE B
        SET
            jData = X.NewJson,
            records = X.Total
        FROM Batch B
        CROSS APPLY (
            SELECT
                COALESCE(
                    '[' + STRING_AGG(J.[value], ',') + ']',
                    '[]'
                ) AS NewJson,
                COUNT(*) AS Total
            FROM OPENJSON(B.jData) J
            WHERE JSON_VALUE(J.[value], '$[3]') <> 'No'
        ) X
        WHERE B.id = ${loteId};
        `;

        return exe("DoQuery", { sql: query });

      }

      function refrescarLoteDeExcluidos(id, loteId){
          handleSearchBatch();

          setLoteId(id);

          const nuevaPaginacion = {
            current: 1,
            pageSize: paginationDetail.pageSize || 15,
            total: 0
          };

          setPaginationDetail(nuevaPaginacion);

          const params = {
            pagination: nuevaPaginacion,
            loading: true,
            data: [],
            loteId: id,
          };

          loadDataLoteDetalle(params);
      }      

      */
      const formatDate = (date) => {
          const yyyy = date.getFullYear();
          const mm = String(date.getMonth() + 1).padStart(2, "0"); // Mes (0–11)
          const dd = String(date.getDate()).padStart(2, "0");

          return `${yyyy}/${mm}/${dd}`;
      }
      
      /* ************************ */
      // Detalle del lote - fin
      /* ************************ */

      // Workflow actions are disabled in this tab. The batch grid only needs
      // the paginated batch data; wfId is preserved for the detail view.

      const loadDataBatch = (pagination = {}) => {
          const current = Number(pagination.current) > 0 ? Number(pagination.current) : 1;
          const pageSize = Number(pagination.pageSize) > 0 ? Number(pagination.pageSize) : 25;

          setLoadingBatch(true);
          const context = `{row:{currentPage:${current}, pageSize:${pageSize}, batchCode:'ANNIVERSARYLOTEVIEW'}}`;

          exe("ExeChain",{
              chain: "cmdPaginationBatch",
              context: context
          })
          .then(r => {
              if(r.ok){
                  const outData = r && r.outData && !Array.isArray(r.outData)
                    ? r.outData
                    : (r || {});
                  const polizaPaginada = Array.isArray(outData.data) ? outData.data : [];
                  const total = Number(outData.total || r.total || 0);
                  setSearchTotalBatch(total);
                  setTableDataBatch(polizaPaginada);
                  setPaginationBatch({ current: current, pageSize: pageSize, total: total });
              } else{
                  notification.error({ message: 'Error', description: r.msg, duration: 10 });
              }
              setLoadingBatch(false);
          })
          .catch(error => {
              setLoadingBatch(false);
              notification.error({
                  message: 'Error',
                  description: error && error.message ? error.message : 'No fue posible cargar los lotes.',
                  duration: 10
              });
          });
      }

      const onOpenModal = (record) => {
        setModalState({
          modalFormVisible: true,
          modalFormId: record.Process.formId,
          processId: record.Process.id
        });
      }

      const onClose = (record) => {
        setModalState({
          modalFormVisible: false,
          modalFormId: null,
          processId: null
        });
      }

      function showBatchInfo(config) {
        showBatchNotification('info', config);
      }

      function showBatchNotification(type, config) {
        const input = config || {};
        const fallbackDescription = 'No se recibieron detalles adicionales.';
        const safeDescription = String(input.description === undefined || input.description === null
          ? ''
          : input.description).trim() || fallbackDescription;
        const notify = notification[type] || notification.info;

        notify({
          ...input,
          className: `${input.className || ''} policy-renew-notification`.trim(),
          description: (
            <div style={{ display: 'block', color: '#595959', whiteSpace: 'normal' }}>
              {safeDescription}
            </div>
          )
        });
      }

      function beginBatchProgress(batchId, processType, processUserEmail) {
        const validBatchId = Number(batchId || 0);
        if (validBatchId <= 0) {
          throw new Error('No se recibió un lote válido para monitorear.');
        }

        if (intervalId) {
          clearInterval(intervalId);
        }

        setProcessBatchId(validBatchId);
        setProcessType(processType);
        setProcessActive(true);
        setPercent(0);

        let isRunning = false;
        const id = setInterval(() => {
          if (isRunning) return;
          isRunning = true;

          getBatchProcessed(validBatchId)
            .then(current => {
              setPercent(current);

              if (current >= 100) {
                clearInterval(id);
                setIntervalId(null);
                const finishProcess = processType === 'issuance'
                  ? exe('ExeChain', {
                      chain: 'cmdUpdateRenewalPolicyIssuanceBatch',
                      context: '{ loteId: ' + loteId + ' }'
                    }).then(result => {
                      const response = result && result.outData ? result.outData : result;
                      if (!response || response.ok === false) {
                        throw new Error(response && response.msg
                          ? response.msg
                          : 'No fue posible actualizar los resultados del lote de emisión.');
                      }
                    })
                    /* }).then(() => exe('ExeChain', {
                      // The issuance command updates the event user directly.
                      context: JSON.stringify({
                        processBatchId: validBatchId,
                        userEmail: processUserEmail || ''
                      })
                    })).then(result => {
                      const response = result && result.outData ? result.outData : result;
                      if (!response || response.ok === false) {
                        throw new Error(response && response.msg
                          ? response.msg
                          : 'No fue posible actualizar el usuario de las actividades de emisión.');
                      }
                    }) */
                  : Promise.resolve(); /*
                      // Quotation event user is updated inside cmdQuotePreview.
                      context: JSON.stringify({
                        processBatchId: validBatchId,
                        userEmail: processUserEmail || ''
                      })
                    }).then(result => {
                      const response = result && result.outData ? result.outData : result;
                      if (!response || response.ok === false) {
                        throw new Error(response && response.msg
                          ? response.msg
                          : 'No fue posible actualizar el usuario de los eventos de cotización.');
                      }
                    }); */

                finishProcess
                  .then(() => {
                    setProcessActive(false);
                    handleRefreshDetail();
                    return showErrors({
                      loteId: loteId,
                      processBatchId: validBatchId,
                      processType: processType
                    });
                  })
                  .then(hasErrors => {
                    if (hasErrors === false) {
                      const completionMessage = processType === 'issuance'
                        ? 'Proceso de emisión finalizado, verifique los resultados.'
                        : 'Proceso de cotización finalizado, verifique los resultados.';
                      showBatchInfo({
                        message: processType === 'issuance' ? 'Lote de emisión' : 'Lote de tarificación',
                        description: completionMessage || 'El proceso finalizó correctamente.',
                        duration: 3
                      });
                    }
                  })
                  .catch(error => {
                    setProcessActive(false);
                    notification.error({
                      message: 'Error actualizando el lote',
                      description: error && error.message ? error.message : String(error),
                      duration: 10
                    });
                  });
              }
            })
            .catch(error => {
              clearInterval(id);
              setIntervalId(null);
              setProcessActive(false);
              notification.error({ message: 'Error', description: error && error.message ? error.message : String(error), duration: 10 });
            })
            .finally(() => {
              isRunning = false;
            });
        }, intervaloTiempo * 1000);

        setIntervalId(id);
      }

      function getBatchProcessed(batchId) {
        return exe('SetBatchResults', { batchId: batchId })
          .then(result => {
            if (result && result.ok === false) {
              throw new Error(result.msg || 'No fue posible actualizar el progreso del lote.');
            }

            return exe('RepoBatch', {
              operation: 'GET',
              filter: `id = ${batchId}`
            });
          })
          .then(result => {
            if (!result || result.ok === false) {
              throw new Error(result && result.msg ? result.msg : 'No fue posible consultar el progreso del lote.');
            }

            const data = Array.isArray(result.outData) ? result.outData[0] : result.outData;
            if (!data) return 0;

            const records = Number(data.records || 0);
            const processed = Number(data.processed || 0);
            const success = Number(data.success || 0);
            const errors = Number(data.error || 0);
            const completed = processed || success + errors;

            if (records <= 0) {
              return String(data.status || '').toUpperCase() === 'FINISHED' ? 100 : 0;
            }

            return Math.min(100, Math.round((completed / records) * 100));
          });
      }

      async function reload(){
        //reload
      }
      useEffect(()=>{
          reload();
      },[]);

      return (
          <div className="renovacion-shell">
            <Layout className="renovacion-layout">
              <Content>
                  <Card className="renovacion-card" bordered={false} bodyStyle={{ padding: 0 }}>
                      <Tabs activeKey={activeTab} onChange={setActiveTab} type="card" tabBarStyle={{ marginBottom: 0, paddingLeft: '10px', paddingTop: '10px' }}>
                          <TabPane
                              tab={<span><FileSearchOutlined />Pólizas</span>}
                              key="1">
                              {/* Renderizamos el contenido de la pestaña 1 */}
                              <TabContent1 handleSearchBatch={handleSearchBatch} 
                                setLoadingBatch={setLoadingBatch}
                                setActiveTab={setActiveTab}/>
                          </TabPane>
                          <TabPane tab={<span><FileProtectOutlined />Lotes de Renovación</span>} key="2">
                              <TabContent2 
                                  tableDataBatch={tableDataBatch}
                                  loadingBatch={loadingBatch}
                                  searchTotalBatch={searchTotalBatch}
                                  paginationBatch={paginationBatch}
                                  handleTableChangeBatch={handleTableChangeBatch}
                                  handleSearchBatch={handleSearchBatch}
                                  handleViewDetail={handleViewDetail}
                                  onOpenModal={onOpenModal}
                              />
                          </TabPane>
                          <TabPane
                              tab={<span><EyeOutlined />Detalle de Lote</span>}
                              key="3"
                              disabled={!loteId}
                          >
                              <TabContent3
                                loteId={loteId}
                                wfId={wfId}
                                tableData={tableDataDetail}
                                loadDataPolizas={loadDataLoteDetalle}
                                searchTotal={searchTotalDetail}
                                pagination={paginationDetail}
                                handleTableChange={handleTableChangeDetail}
                                paginacion={paginationDetail}
                                loading={loadingBatch}
                                processActive={processActive}
                                processType={processType}
                                percent={percent}
                                handleRefresh={handleRefreshDetail}
                                onExport={handleExportDetail}
                                exportLoading={exportDetailLoading}
                                handleCalculate={handleCalculate}
                                handleRenew={handleRenew}
                                handleRemove={handleRemoveFromBatch}
                                selectedRowDetailKeys={selectedRowDetailKeys}
                                onSelectChange={onSelectChange}
                                handleViewResults={handleViewResults}
                                onViewPolicy={handleViewPolicy}
                                cancelledSummary={cancelledDetail}
                              />
                          </TabPane>
                      </Tabs>
                  </Card>
                  <ModalForm  
                    modalFormId={modalState.modalFormId}
                    processId={modalState.processId}
                    modalFormVisible={modalState.modalFormVisible}
                    onReload={reload}
                    onCancel={onClose}
                    />
                  <ResultRenewQuoteBatchModal
                    visible={resultsModalVisible}
                    data={tableDataResults}
                    loading={loadingResults}
                    total={searchTotalResults}
                    pagination={paginationResults}
                    handleTableChange={handleTableChangeResults}
                    onCancel={handleCloseResults}
                    />
              </Content>
            </Layout>
          </div>
      );
    };

    return <RenovacionMainView  />
}
