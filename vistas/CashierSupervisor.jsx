/**
 * @author Michael Delgado
 * @created 2026/09/09
 * @name CashierSupervisor
 * @version 1.0
 * @purpose: Manage cashier workspaces, movements, payments and premium reversals.
 */
() => {
  const {
    Button,
    Card,
    Checkbox,
    Col,
    DatePicker,
    Drawer: Panel,
    Form,
    Dropdown,
    Layout,
    Input,
    InputNumber,
    Modal,
    Row,
    Select,
    Switch,
    Space,
    Spin,
    Table,
    Tag,
    Tooltip,
    message
  } = A;
  const { Option } = Select;

  const tabIconStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '1em',
    height: '1em',
    marginRight: 6,
    flex: 'none',
    verticalAlign: 'middle',
    lineHeight: 1,
    color: 'inherit'
  };

  const TabIcon = ({ label, children }) => (
    <span role="img" aria-label={label} className="anticon" style={tabIconStyle}>
      {children}
    </span>
  );

  const SearchIcon = () => (
    <span role="img" aria-label="search" className="anticon anticon-search">
      <svg viewBox="64 64 896 896" focusable="false" data-icon="search" width="1em" height="1em" fill="currentColor" aria-hidden="true">
        <path d="M909.6 854.5L649.9 594.8C690.2 542.7 712 479 712 412c0-80.2-31.3-155.4-87.9-212.1C567.4 143.2 492.2 112 412 112s-155.5 31.3-212.1 87.9C143.2 256.5 112 331.8 112 412s31.3 155.5 87.9 212.1C256.6 680.8 331.8 712 412 712c67 0 130.6-21.8 182.7-62l259.7 259.6a8.2 8.2 0 0 0 11.6 0l43.6-43.5a8.2 8.2 0 0 0 0-11.6zM570.4 570.4C528 612.7 471.8 636 412 636s-116-23.3-158.4-65.6C211.3 528 188 471.8 188 412s23.3-116.1 65.6-158.4C296 211.3 352.2 188 412 188s116.1 23.2 158.4 65.6S636 352.2 636 412s-23.3 116.1-65.6 158.4z"></path>
      </svg>
    </span>
  );

  const CashierIcon = () => (
    <TabIcon label="cash desks">
      <svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor" aria-hidden="true">
        <path d="M768 160H256c-53 0-96 43-96 96v416c0 53 43 96 96 96h512c53 0 96-43 96-96V256c0-53-43-96-96-96zm-16 112v80H240v-80h512zm0 128v272H240V400h512z"></path>
        <path d="M304 456h176v72H304zm240 0h112v72H544zM304 576h112v72H304zm160 0h192v72H464z"></path>
      </svg>
    </TabIcon>
  );

  const SummaryIcon = () => (
    <TabIcon label="cash desk details">
      <svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor" aria-hidden="true">
        <path d="M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm0 80c203.9 0 368 164.1 368 368S715.9 880 512 880 144 715.9 144 512 308.1 144 512 144z"></path>
        <path d="M512 272a56 56 0 1 0 0 112 56 56 0 0 0 0-112zm-48 176h96v272h-96z"></path>
      </svg>
    </TabIcon>
  );

  const PremiumIcon = () => (
    <TabIcon label="paid premiums">
      <svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor" aria-hidden="true">
        <path d="M512 128c-211.7 0-384 172.3-384 384s172.3 384 384 384 384-172.3 384-384S723.7 128 512 128zm0 80c167.7 0 304 136.3 304 304S679.7 816 512 816 208 679.7 208 512 344.3 208 512 208z"></path>
        <path d="M464 336h96l-24 256h-48zM424 624h176v64H424z"></path>
      </svg>
    </TabIcon>
  );

  const DepositIcon = () => (
    <TabIcon label="premium deposits">
      <svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor" aria-hidden="true">
        <path d="M512 144L320 336h112v224h160V336h112L512 144z"></path>
        <path d="M256 688h512v80H256z"></path>
      </svg>
    </TabIcon>
  );

  const BankIcon = () => (
    <TabIcon label="bank deposits">
      <svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor" aria-hidden="true">
        <path d="M128 384h768L512 144 128 384zm160-64L512 224l224 96H288z"></path>
        <path d="M192 416h96v256h-96zm160 0h96v256h-96zm160 0h96v256h-96zm160 0h96v256h-96zM128 704h768v80H128zm-32 112h832v64H96z"></path>
      </svg>
    </TabIcon>
  );

  const ReportIcon = () => (
    <TabIcon label="reports">
      <svg viewBox="64 64 896 896" width="1.15em" height="1.15em" fill="currentColor" aria-hidden="true">
        <path d="M240 160h320c8.5 0 16.6 3.4 22.6 9.4l160 160c6 6 9.4 14.1 9.4 22.6v448c0 17.7-14.3 32-32 32H240c-17.7 0-32-14.3-32-32V192c0-17.7 14.3-32 32-32zm320 44.1V352h147.9L560 204.1zM304 448h352v56H304zm0 112h352v56H304zm0 112h224v56H304z"></path>
      </svg>
    </TabIcon>
  );

  const RefreshIcon = () => (
    <TabIcon label="refresh">
      <svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor" aria-hidden="true">
        <path d="M480 128c-194.4 0-352 157.6-352 352s157.6 352 352 352c98.1 0 187-40.1 250.8-104.8l-56.6-56.6C626.8 718.6 557.3 752 480 752c-150.2 0-272-121.8-272-272s121.8-272 272-272c73.4 0 139.9 29.1 189 76.4L576 368h224V144l-74.2 74.2C662.6 162.5 577.1 128 480 128z"></path>
      </svg>
    </TabIcon>
  );

  const ExportIcon = () => (
    <TabIcon label="export">
      <svg viewBox="64 64 896 896" width="1em" height="1em" fill="currentColor" aria-hidden="true">
        <path d="M480 96l192 192h-96v224h-192V288h-96L480 96zm-288 544h96v96h384v-96h96v192H192V640z"></path>
      </svg>
    </TabIcon>
  );

  const [form] = Form.useForm();
  const [searchVisible, setSearchVisible] = React.useState(false);
  const [branches, setBranches] = React.useState([]);
  const [cashiers, setCashiers] = React.useState([]);
  const [cashierLoading, setCashierLoading] = React.useState(false);
  const [selectedCashierRow, setSelectedCashierRow] = React.useState(null);
  const [activeTab, setActiveTab] = React.useState('cash-desks');
  const [transferRows, setTransferRows] = React.useState([]);
  const [transferLoading, setTransferLoading] = React.useState(false);
  const [transferPagination, setTransferPagination] = React.useState({ current: 1, pageSize: 25 });
  const [transferTotal, setTransferTotal] = React.useState(0);
  const [transferScrollY, setTransferScrollY] = React.useState(420);
  const [movementRows, setMovementRows] = React.useState([]);
  const [movementLoading, setMovementLoading] = React.useState(false);
  const [movementExportLoading, setMovementExportLoading] = React.useState(false);
  const [movementPagination, setMovementPagination] = React.useState({ current: 1, pageSize: 25 });
  const [movementTotal, setMovementTotal] = React.useState(0);
  const [movementFilters, setMovementFilters] = React.useState({});
  const [movementFilterVisible, setMovementFilterVisible] = React.useState(false);
  const [movementFilterForm] = Form.useForm();
  const [movementPayerOptions, setMovementPayerOptions] = React.useState([]);
  const [movementPayerLoading, setMovementPayerLoading] = React.useState(false);
  const [quickSearchRows, setQuickSearchRows] = React.useState([]);
  const [quickSearchLoading, setQuickSearchLoading] = React.useState(false);
  const [quickSearchMovementNavigationLoading, setQuickSearchMovementNavigationLoading] = React.useState(false);
  const [quickSearchExportLoading, setQuickSearchExportLoading] = React.useState(false);
  const [quickSearchPagination, setQuickSearchPagination] = React.useState({ current: 1, pageSize: 25 });
  const [quickSearchTotal, setQuickSearchTotal] = React.useState(0);
  const [quickSearchFilters, setQuickSearchFilters] = React.useState({});
  const [quickSearchFilterVisible, setQuickSearchFilterVisible] = React.useState(false);
  const [quickSearchSelectedRowKey, setQuickSearchSelectedRowKey] = React.useState(null);
  const [quickSearchFilterForm] = Form.useForm();
  const [quickSearchPayerOptions, setQuickSearchPayerOptions] = React.useState([]);
  const [quickSearchPayerLoading, setQuickSearchPayerLoading] = React.useState(false);
  const [movementSelectedRowKeys, setMovementSelectedRowKeys] = React.useState([]);
  const [accountingMovementsVisible, setAccountingMovementsVisible] = React.useState(false);
  const [accountingMovementsLoading, setAccountingMovementsLoading] = React.useState(false);
  const [accountingMovementsRows, setAccountingMovementsRows] = React.useState([]);
  const [accountingMovementTitle, setAccountingMovementTitle] = React.useState('');
  const [installmentDetailVisible, setInstallmentDetailVisible] = React.useState(false);
  const [installmentDetailRecord, setInstallmentDetailRecord] = React.useState(null);
  const [installmentDetailPayPlanLoading, setInstallmentDetailPayPlanLoading] = React.useState(false);
  const [movementReports, setMovementReports] = React.useState([]);
  const [movementIncomeTypes, setMovementIncomeTypes] = React.useState([]);
  const [supervisorPaymentMethodNames, setSupervisorPaymentMethodNames] = React.useState({});
  const [paidPremiumRows, setPaidPremiumRows] = React.useState([]);
  const [paidPremiumLoading, setPaidPremiumLoading] = React.useState(false);
  const [paidPremiumExportLoading, setPaidPremiumExportLoading] = React.useState(false);
  const [paidPremiumPagination, setPaidPremiumPagination] = React.useState({ current: 1, pageSize: 25 });
  const [paidPremiumTotal, setPaidPremiumTotal] = React.useState(0);
  const [paidPremiumSelectedRowKey, setPaidPremiumSelectedRowKey] = React.useState(null);
  const [transitPremiumRows, setTransitPremiumRows] = React.useState([]);
  const [transitPremiumLoading, setTransitPremiumLoading] = React.useState(false);
  const [transitPremiumExportLoading, setTransitPremiumExportLoading] = React.useState(false);
  const [transitPremiumPagination, setTransitPremiumPagination] = React.useState({ current: 1, pageSize: 25 });
  const [transitPremiumTotal, setTransitPremiumTotal] = React.useState(0);
  const [bankDepositRows, setBankDepositRows] = React.useState([]);
  const [bankDepositLoading, setBankDepositLoading] = React.useState(false);
  const [bankDepositExportLoading, setBankDepositExportLoading] = React.useState(false);
  const [bankDepositPagination, setBankDepositPagination] = React.useState({ current: 1, pageSize: 25 });
  const [bankDepositTotal, setBankDepositTotal] = React.useState(0);
  const [customerStatementVisible, setCustomerStatementVisible] = React.useState(false);
  const [customerStatementDateMode, setCustomerStatementDateMode] = React.useState('cutoff');
  const [supervisorPolicyOptions, setSupervisorPolicyOptions] = React.useState([]);
  const [supervisorPolicyLoading, setSupervisorPolicyLoading] = React.useState(false);
  const [customerStatementForm] = Form.useForm();
  const [supervisorPolicyCodes, setSupervisorPolicyCodes] = React.useState({});
  const cashierSearchTimeoutRef = React.useRef(null);
  const quickSearchPayerSearchTimeoutRef = React.useRef(null);
  const movementPayerSearchTimeoutRef = React.useRef(null);
  const supervisorPolicySearchTimeoutRef = React.useRef(null);
  const shellRef = React.useRef(null);
  const mainViewportRef = React.useRef(null);
  const loadedSupervisorTabsRef = React.useRef({});
  const supervisorMovementNavigationRef = React.useRef(null);

  React.useEffect(() => {
    const styleId = 'cashier-supervisor-style';
    const style = document.getElementById(styleId) || document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .cashier-supervisor-view .cashier-supervisor-toolbar {
        background: #e6f7ff;
        border: 1px solid #91caff;
        border-radius: 0 !important;
        padding: 4px 0;
        margin-bottom: 2px;
        margin-top: -4px;
        margin-left: -4px;
        margin-right: -4px;
        display: flex;
        align-items: center;
        box-shadow: 0 1px 3px rgba(22, 119, 255, 0.12);
      }

      .cashier-supervisor-view .cashier-supervisor-toolbar > .ant-space {
        margin-left: 4px;
      }

      .cashier-supervisor-view .cashier-supervisor-toolbar .cashier-supervisor-outline-button,
      .cashier-supervisor-view .cashier-supervisor-toolbar .cashier-supervisor-outline-button:disabled {
        border-color: #8f9aa7 !important;
      }

      .cashier-supervisor-view .cashier-supervisor-toolbar .cashier-supervisor-outline-button:disabled {
        border-color: #7d8793 !important;
      }

      .cashier-supervisor-view .cashier-supervisor-toolbar .ant-btn:disabled {
        border-color: #6f7b88 !important;
        opacity: 1;
      }

      .cashier-supervisor-view .cashier-supervisor-detail-filter-button {
        border-color: #1677ff !important;
      }

      .cashier-supervisor-view .cashier-supervisor-export-button,
      .cashier-supervisor-view .cashier-supervisor-detail-export-button {
        background: #60b13d !important;
        border-color: #4f9336 !important;
        color: #fff !important;
      }

      .cashier-supervisor-view .cashier-supervisor-reports-button,
      .cashier-supervisor-view .cashier-supervisor-detail-report-button {
        background: #dd603d !important;
        border-color: #bd4d35 !important;
        color: #fff !important;
      }

      .cashier-supervisor-view .cashier-supervisor-accounting-button {
        background: #315f8f !important;
        border-color: #264d75 !important;
        color: #fff !important;
      }

      .cashier-supervisor-view .cashier-supervisor-accounting-button:hover,
      .cashier-supervisor-view .cashier-supervisor-accounting-button:focus {
        background: #264d75 !important;
        border-color: #1f4163 !important;
        color: #fff !important;
      }

      .cashier-supervisor-view .ant-form-item {
        margin-bottom: 10px;
      }

      .cashier-supervisor-view .cashier-supervisor-table .ant-table-thead > tr > th,
      .cashier-supervisor-view .cashier-supervisor-table .ant-table-tbody > tr > td {
        padding: 5px 8px !important;
        font-size: 12px;
        line-height: 18px;
      }

      .cashier-supervisor-view .cashier-supervisor-table .ant-table-container {
        border: 1px solid #cbd1d8;
      }

      .cashier-supervisor-view .cashier-supervisor-table .ant-table-thead > tr > th {
        background: #bfbfbf;
        border-inline-end: 1px solid #cbd1d8 !important;
        border-right: 1px solid #cbd1d8 !important;
        border-bottom: 1px solid #cbd1d8 !important;
      }

      .cashier-supervisor-view .cashier-supervisor-table .ant-table-tbody > tr > td {
        border-inline-end: 0 !important;
        border-right: 0 !important;
        border-bottom: 1px solid #cbd1d8 !important;
      }

      .cashier-supervisor-view .cashier-grid-money-positive {
        color: #237804;
        font-weight: normal;
      }

      .cashier-supervisor-view .cashier-grid-money-negative {
        color: #cf1322;
        font-weight: normal;
      }

      .cashier-supervisor-view .cashier-grid-money-zero {
        color: #262626;
        font-weight: normal;
      }

      .cashier-supervisor-status-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        align-items: center;
        padding: 9px 12px;
        border: 1px solid #e6ebf2;
        border-radius: 6px;
        background: linear-gradient(90deg, #e6f4ff 0%, #4096ff 100%);
        height: 100%;
        overflow: hidden;
      }

      .cashier-supervisor-status-item {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
      }

      .cashier-supervisor-status-item strong {
        color: #595959;
      }

      .cashier-supervisor-status-open {
        color: #237804;
        background: #f6ffed;
        border-color: #b7eb8f;
      }

      .cashier-supervisor-status-closed {
        color: #ad4e00;
        background: #fff7e6;
        border-color: #ffd591;
      }

      .cashier-supervisor-view .cashier-supervisor-selected-row > td {
        background: #86b4ff !important;
      }

      .cashier-supervisor-view .ant-table-tbody > tr {
        cursor: pointer;
      }

      .cashier-supervisor-view .ant-table-tbody > tr:hover > td {
        background: #f5faff !important;
      }

      .cashier-supervisor-view .cashier-supervisor-selected-row:hover > td {
        background: #86b4ff !important;
      }

      .cashier-supervisor-view .cashier-supervisor-cash-desk-table .ant-table-tbody > tr:not(.cashier-supervisor-selected-row):hover > td {
        background: #b7d7ff !important;
        background-color: #b7d7ff !important;
      }

      .cashier-supervisor-view .cashier-supervisor-cash-desk-row:hover > td {
        background: #b7d7ff !important;
        background-color: #b7d7ff !important;
      }

      .cashier-supervisor-view .ant-table-tbody > tr:hover:not(.ant-table-row-selected):not(.cashier-supervisor-selected-row) > td {
        background: #b7d7ff !important;
        background-color: #b7d7ff !important;
      }

      .cashier-supervisor-view .ant-table-tbody > tr.ant-table-row-selected > td,
      .cashier-supervisor-view .ant-table-tbody > tr.cashier-supervisor-selected-row > td,
      .cashier-supervisor-view .ant-table-tbody > tr.ant-table-row-selected:hover > td,
      .cashier-supervisor-view .ant-table-tbody > tr.cashier-supervisor-selected-row:hover > td {
        background: #86b4ff !important;
        background-color: #86b4ff !important;
      }

      .cashier-supervisor-shell {
        --cashier-supervisor-north-height: 44px;
        height: 100dvh;
        width: 100%;
        min-height: 0;
        overflow: hidden;
        padding: 4px 8px 8px 8px;
        box-sizing: border-box;
      }

      .cashier-supervisor-layout {
        height: 100%;
        min-height: 0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        background: transparent;
      }

      .cashier-supervisor-north {
        flex: 0 0 var(--cashier-supervisor-north-height);
        min-height: 0;
        margin-bottom: 8px;
      }

      .cashier-supervisor-center {
        flex: 1 1 auto;
        min-height: 0;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }

      .cashier-supervisor-view {
        height: 100%;
        min-height: 0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }

      .cashier-supervisor-main {
        flex: 1 1 auto;
        min-height: 0;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }

      .cashier-supervisor-view .cashier-supervisor-toolbar {
        flex: 0 0 auto;
      }

      .cashier-supervisor-tab-bar {
        display: flex;
        flex: 0 0 auto;
        gap: 2px;
        border-bottom: 1px solid #b8c0ca;
      }

      .cashier-supervisor-tab {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        border: 1px solid #cbd1d8;
        border-bottom: 2px solid transparent;
        background: transparent;
        color: #262626;
        cursor: pointer;
        padding: 9px 14px;
        font: inherit;
        line-height: 20px;
        border-radius: 4px 4px 0 0;
        margin-bottom: -1px;
      }

      .cashier-supervisor-tab:hover {
        color: #1677ff;
        background: #fafafa;
      }

      .cashier-supervisor-tab:disabled {
        color: #bfbfbf;
        cursor: not-allowed;
        background: transparent;
      }

      .cashier-supervisor-tab.active {
        color: #1677ff;
        background: #fff;
        border-color: #aeb8c4;
        border-bottom-color: #1677ff;
      }

      .cashier-supervisor-tab-content {
        flex: 1 1 auto;
        min-height: 0;
        display: flex;
        flex-direction: column;
        overflow: auto;
        border: 1px solid #cbd1d8;
        border-top: 0;
        border-radius: 0 0 4px 4px;
      }

      .cashier-supervisor-tab-content > .ant-spin-nested-loading,
      .cashier-supervisor-tab-content > .ant-spin-nested-loading > .ant-spin-container {
        flex: 1 1 auto;
        min-height: 0;
        display: flex;
        flex-direction: column;
      }

      .cashier-supervisor-tab-content > .ant-card {
        flex: 1 1 auto;
        min-height: 0;
      }

      .cashier-supervisor-view .ant-tabs {
        flex: 1 1 auto;
        display: flex;
        flex-direction: column;
        min-height: 0;
      }

      .cashier-supervisor-view .ant-tabs-content-holder {
        flex: 1 1 auto;
        min-height: 0;
      }

      .cashier-supervisor-view .ant-tabs-content {
        height: 100%;
        min-height: 0;
      }

      .cashier-supervisor-view .ant-tabs-tabpane {
        height: 100%;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        min-height: 0;
      }

      .cashier-supervisor-view .ant-tabs-tabpane > .ant-card {
        flex: 1 1 auto;
        min-height: 0;
      }

      .cashier-supervisor-view .ant-card {
        height: 100%;
        display: flex;
        flex-direction: column;
        min-height: 0;
      }

      .cashier-supervisor-view .ant-card-body {
        flex: 1 1 auto;
        min-height: 0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }

      .cashier-supervisor-view .cashier-supervisor-tab-content .ant-card > .ant-card-body {
        padding: 4px !important;
      }

      .cashier-supervisor-view .cashier-supervisor-table {
        flex: 1 1 auto;
        min-height: 0;
        display: flex;
        flex-direction: column;
      }

      .cashier-supervisor-view .cashier-supervisor-table .ant-table-pagination {
        flex: 0 0 auto;
        margin: 4px 0 0 0 !important;
      }

      .cashier-supervisor-view .cashier-supervisor-table .ant-table-body {
        overflow: auto !important;
      }

      /* Transit premiums has independent table sizing and presentation. */
      .cashier-supervisor-view .cashier-supervisor-transit-premium-table .ant-table-thead > tr > th,
      .cashier-supervisor-view .cashier-supervisor-transit-premium-table .ant-table-tbody > tr > td {
        padding: 5px 8px !important;
        font-size: 12px;
        line-height: 18px;
      }

      .cashier-supervisor-view .cashier-supervisor-transit-premium-table .ant-table-thead > tr > th {
        background: #bfbfbf;
        border-inline-end: 1px solid #cbd1d8 !important;
        border-right: 1px solid #cbd1d8 !important;
        border-bottom: 1px solid #cbd1d8 !important;
      }

      .cashier-supervisor-view .cashier-supervisor-transit-premium-table .ant-table-tbody > tr > td {
        border-inline-end: 0 !important;
        border-right: 0 !important;
        border-bottom: 1px solid #cbd1d8 !important;
      }

      .cashier-supervisor-view .cashier-supervisor-transit-premium-table .ant-table-body {
        overflow: auto !important;
      }

      .cashier-supervisor-paid-premium-summary {
        padding: 8px 14px 10px 34px;
        background: #fafafa;
        font-size: 12px;
        line-height: 20px;
      }

      .cashier-supervisor-paid-premium-summary-title {
        font-weight: 600;
        color: #262626;
      }

      .cashier-supervisor-paid-premium-summary-line {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        align-items: center;
        color: #434343;
      }

      .cashier-supervisor-paid-premium-summary-complementary {
        margin-top: 2px;
      }

      .cashier-supervisor-reference-cell {
        display: block;
        width: 100%;
        max-width: 120px;
        box-sizing: border-box;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        cursor: help;
      }

      .cashier-supervisor-quick-search-type-cell {
        display: block;
        width: 100%;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        cursor: help;
      }

      .cashier-supervisor-transit-reference-cell {
        display: block;
        width: 100%;
        max-width: 200px;
        box-sizing: border-box;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        cursor: help;
      }

      .cashier-supervisor-accounting-text {
        display: block;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        cursor: help;
      }

      .cashier-supervisor-accounting-table .ant-table-thead > tr > th,
      .cashier-supervisor-accounting-table .ant-table-tbody > tr > td {
        padding: 5px 8px !important;
        font-size: 12px;
        line-height: 18px;
      }

      .cashier-supervisor-accounting-table .ant-table-container {
        border: 1px solid #cbd1d8;
      }

      .cashier-supervisor-accounting-table .ant-table-thead > tr > th {
        background: #bfbfbf;
        border-inline-end: 1px solid #cbd1d8 !important;
        border-right: 1px solid #cbd1d8 !important;
        border-bottom: 1px solid #cbd1d8 !important;
      }

      .cashier-supervisor-accounting-table .ant-table-tbody > tr > td {
        border-inline-end: 0 !important;
        border-right: 0 !important;
        border-bottom: 1px solid #cbd1d8 !important;
      }

      .cashier-supervisor-accounting-master-table .ant-table-expanded-row > .ant-table-cell {
        padding: 0 !important;
        background: #fff;
      }

      .cashier-supervisor-accounting-master-table .ant-table-expanded-row-fixed {
        width: 100% !important;
        margin: 0 !important;
      }

      .cashier-supervisor-accounting-lines-table {
        width: 100%;
      }

      .cashier-supervisor-accounting-lines-table .ant-table {
        margin: 0 !important;
      }

      .cashier-supervisor-accounting-lines-table .ant-table,
      .cashier-supervisor-accounting-lines-table .ant-table-container,
      .cashier-supervisor-accounting-lines-table .ant-table-content,
      .cashier-supervisor-accounting-lines-table table {
        width: 100% !important;
      }

      .cashier-supervisor-cash-desk-detail-table .ant-table-expanded-row > .ant-table-cell {
        padding: 0 !important;
        background: #fff;
      }

      .cashier-supervisor-cash-desk-detail-table .ant-table-expanded-row-fixed {
        width: 100% !important;
        margin: 0 !important;
      }

      .cashier-supervisor-cash-desk-detail-lines-table {
        width: 100%;
      }

      .cashier-supervisor-cash-desk-detail-lines-table .ant-table {
        margin: 0 !important;
      }

      .cashier-supervisor-cash-desk-detail-lines-table .ant-table,
      .cashier-supervisor-cash-desk-detail-lines-table .ant-table-container,
      .cashier-supervisor-cash-desk-detail-lines-table .ant-table-content,
      .cashier-supervisor-cash-desk-detail-lines-table table {
        width: 100% !important;
      }

      .cashier-supervisor-cash-desk-detail-lines-table .ant-table-content {
        overflow: visible !important;
      }

      .cashier-supervisor-destination-cell {
        display: block;
        max-width: 220px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        cursor: help;
      }

      .cashier-supervisor-installment-detail-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px 14px;
        margin-bottom: 14px;
      }

      .cashier-supervisor-installment-detail-item {
        border: 1px solid #cbd1d8;
        border-radius: 6px;
        padding: 7px 9px;
        background: #fbfcff;
        min-width: 0;
      }

      .cashier-supervisor-installment-detail-label {
        display: block;
        color: #5f6b7a;
        font-size: 11px;
        line-height: 16px;
      }

      .cashier-supervisor-installment-detail-value {
        display: block;
        color: #1f2937;
        font-size: 12px;
        font-weight: 600;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .cashier-supervisor-installment-section-title {
        background: #eef0f3;
        border-radius: 6px;
        color: #262626;
        font-weight: 600;
        margin: 0 0 8px 0;
        padding: 7px 10px;
      }

      .cashier-supervisor-user-email {
        color: #1677ff;
        cursor: pointer;
        white-space: normal;
      }

      .cashier-supervisor-payment-methods {
        font-size: 11px;
        line-height: 1.2;
        white-space: normal;
        word-break: break-word;
        cursor: pointer;
        color: #1677ff;
      }

      .cashier-supervisor-shell .ant-checkbox-inner {
        border-color: #5b6573;
      }

      .cashier-supervisor-shell .ant-checkbox:hover .ant-checkbox-inner,
      .cashier-supervisor-shell .ant-checkbox-wrapper:hover .ant-checkbox-inner {
        border-color: #1f2937;
      }

      .cashier-supervisor-shell .ant-radio-inner {
        border-color: #5b6573;
        border-width: 2px;
      }

      .cashier-supervisor-shell .ant-radio:hover .ant-radio-inner,
      .cashier-supervisor-shell .ant-radio-wrapper:hover .ant-radio-inner {
        border-color: #1f2937;
      }
    `;
    if (!style.parentNode) {
      document.head.appendChild(style);
    }

    return () => {
      const currentStyle = document.getElementById(styleId);
      if (currentStyle) currentStyle.remove();
    };
  }, []);

  React.useEffect(() => {
    loadBranches();
    loadSupervisorMovementIncomeTypes();
    loadSupervisorPaymentMethodCatalog();
    loadSupervisorMovementReports();
    applyCurrentMonthDefaults();

    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    const layoutContent = document.querySelector('.ant-layout-content');
    const layoutRoot = document.querySelector('.ant-layout');
    const previousLayoutContentOverflow = layoutContent ? layoutContent.style.overflow : '';
    const previousLayoutRootOverflow = layoutRoot ? layoutRoot.style.overflow : '';
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    if (layoutContent) {
      layoutContent.style.overflow = 'hidden';
    }
    if (layoutRoot) {
      layoutRoot.style.overflow = 'hidden';
    }

    const updateScrollHeight = () => {
      const availableHeight = Math.max(300, Math.floor(window.innerHeight - 12));
      const computed = Math.max(180, Math.floor(availableHeight - 300));
      setTransferScrollY(computed);
    };

    updateScrollHeight();
    const resizeObserver = typeof ResizeObserver !== 'undefined' && shellRef.current
      ? new ResizeObserver(updateScrollHeight)
      : null;

    if (resizeObserver && shellRef.current) {
      resizeObserver.observe(shellRef.current);
    }

    window.addEventListener('resize', updateScrollHeight);

    return () => {
      if (cashierSearchTimeoutRef.current) {
        clearTimeout(cashierSearchTimeoutRef.current);
      }
      if (quickSearchPayerSearchTimeoutRef.current) {
        clearTimeout(quickSearchPayerSearchTimeoutRef.current);
      }
      window.removeEventListener('resize', updateScrollHeight);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
      if (layoutContent) {
        layoutContent.style.overflow = previousLayoutContentOverflow;
      }
      if (layoutRoot) {
        layoutRoot.style.overflow = previousLayoutRootOverflow;
      }
    };
  }, []);

  React.useEffect(() => {
    setMovementRows([]);
    setMovementTotal(0);
    setMovementSelectedRowKeys([]);
    setAccountingMovementsVisible(false);
    setAccountingMovementsRows([]);
    setAccountingMovementTitle('');
    setPaidPremiumRows([]);
    setPaidPremiumTotal(0);
    setPaidPremiumSelectedRowKey(null);
    setTransitPremiumRows([]);
    setTransitPremiumTotal(0);
    loadedSupervisorTabsRef.current = {};
  }, [selectedCashierRow && selectedCashierRow.id]);

  React.useEffect(() => {
    const workspaceId = Number(selectedCashierRow && selectedCashierRow.id);
    if (!Number.isFinite(workspaceId) || workspaceId <= 0) return;

    const tabKey = `${workspaceId}:${activeTab}`;
    if (loadedSupervisorTabsRef.current[tabKey]) return;

    if (activeTab === 'details') {
      const pendingNavigation = supervisorMovementNavigationRef.current
        && Number(supervisorMovementNavigationRef.current.workspaceId) === workspaceId
        ? supervisorMovementNavigationRef.current
        : null;
      supervisorMovementNavigationRef.current = null;
      loadSupervisorMovements({
        workspaceId,
        pagination: {
          current: pendingNavigation ? pendingNavigation.page : 1,
          pageSize: movementPagination.pageSize
        },
        filters: pendingNavigation && pendingNavigation.filters
          ? pendingNavigation.filters
          : movementFilters,
        selectedMovementId: pendingNavigation ? pendingNavigation.transferId : null
      });
    } else if (activeTab === 'premiums') {
      loadSupervisorPaidPremiums({
        pagination: { current: 1, pageSize: paidPremiumPagination.pageSize }
      });
    } else if (activeTab === 'transit-premiums') {
      loadSupervisorTransitPremiums({
        pagination: { current: 1, pageSize: transitPremiumPagination.pageSize }
      });
    } else if (activeTab === 'bank-deposits') {
      loadSupervisorBankDeposits({
        pagination: { current: 1, pageSize: bankDepositPagination.pageSize }
      });
    }
  }, [selectedCashierRow && selectedCashierRow.id, activeTab]);

  React.useEffect(() => {
    if (!selectedCashierRow && activeTab !== 'cash-desks' && activeTab !== 'quick-search') {
      setActiveTab('cash-desks');
    }
  }, [selectedCashierRow, activeTab]);

  const premiumRows = [
    { id: 1, payment: 'ROC-000001', policy: 'POL-000001', installment: 1, premium: 120, expenses: 0, tax: 8.4, interest: 0, total: 128.4 },
    { id: 2, payment: 'ROC-000002', policy: 'POL-000002', installment: 1, premium: 95, expenses: 0, tax: 6.65, interest: 0, total: 101.65 }
  ];

  function formatMoney(value) {
    const number = Number(value || 0);
    return number.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function renderGridMoney(value) {
    const amount = Number(value || 0);
    let className = 'cashier-grid-money-zero';

    if (Number.isFinite(amount) && amount > 0) {
      className = 'cashier-grid-money-positive';
    } else if (Number.isFinite(amount) && amount < 0) {
      className = 'cashier-grid-money-negative';
    }

    return <span className={className}>{formatMoney(value)}</span>;
  }

  function formatDate(value) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return String(value);
    }

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}-${month}-${year}`;
  }

  function formatDateSlash(value) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return String(value);
    }

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}/${month}/${year}`;
  }

  function formatDateTime(value) {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return String(value);
    }
    return date.toLocaleString('es-ES');
  }

  function getSupervisorMovementChildren(group) {
    if (!group) return [];
    if (Array.isArray(group.AllocationMovements)) return group.AllocationMovements;
    if (Array.isArray(group.movements)) return group.movements;
    if (Array.isArray(group.Movements)) return group.Movements;
    return [];
  }

  function getSupervisorMovementFirst(group) {
    return getSupervisorMovementChildren(group)[0] || group || {};
  }

  function getSupervisorMovementValues(group, field) {
    const values = [group].concat(getSupervisorMovementChildren(group))
      .map(item => item && item[field])
      .filter(value => value !== undefined && value !== null && String(value).trim() !== '')
      .map(value => String(value));
    return Array.from(new Set(values));
  }

  function getSupervisorMovementNames(group, relation, field) {
    const values = [group].concat(getSupervisorMovementChildren(group))
      .map(item => item && item[relation] && item[relation][field])
      .filter(value => value !== undefined && value !== null && String(value).trim() !== '')
      .map(value => String(value));
    return Array.from(new Set(values));
  }

  function getSupervisorDestinationAccounts(group) {
    const values = [group].concat(getSupervisorMovementChildren(group))
      .map(item => {
        const account = item && item.DestinationAccount;
        const id = Number(account && (account.id || account.accountId) || item && item.destinationAccountId || 0);
        const accNo = account && account.accNo ? String(account.accNo) : '';
        const name = account && account.name ? String(account.name) : '';
        return { id, accNo, name };
      })
      .filter(item => item.id > 0 || item.accNo || item.name);

    return values.filter((value, index, items) => items.findIndex(item =>
      (value.id > 0 && item.id === value.id) ||
      (value.id <= 0 && value.accNo && item.accNo === value.accNo) ||
      (value.id <= 0 && !value.accNo && item.name === value.name)
    ) === index);
  }

  function getSupervisorPolicyIds(group) {
    const values = [];
    const add = value => {
      const id = Number(value);
      if (Number.isFinite(id) && id > 0 && values.indexOf(id) < 0) values.push(id);
    };

    [group].concat(getSupervisorMovementChildren(group)).forEach(item => {
      add(item && item.lifePolicyId);
      add(item && item.policyId);

      const allocations = [item && item.Allocation, item && item.allocation]
        .filter(allocation => allocation);
      allocations.forEach(allocation => {
        const installments = allocation.InstallmentPremiums || allocation.installmentPremiums;
        if (Array.isArray(installments)) {
          installments.forEach(installment => add(installment && installment.lifePolicyId));
        }
      });

      const installments = item && (item.InstallmentPremiums || item.installmentPremiums);
      if (Array.isArray(installments)) {
        installments.forEach(installment => add(installment && installment.lifePolicyId));
      }
    });
    return values;
  }

  async function loadSupervisorPolicyCodes(groups) {
    const codes = await fetchSupervisorPolicyCodes(groups);
    if (codes === null) return;

    setSupervisorPolicyCodes(current => ({ ...current, ...codes }));
  }

  // Policy codes by id; null when the groups carry no policy. One JSON list
  // instead of an IN list, so an export of thousands of rows is one fast query.
  async function fetchSupervisorPolicyCodes(groups) {
    const seen = new Set();
    const policyIds = [];
    (Array.isArray(groups) ? groups : []).forEach(group => {
      getSupervisorPolicyIds(group).forEach(policyId => {
        if (seen.has(policyId)) return;
        seen.add(policyId);
        policyIds.push(policyId);
      });
    });

    if (policyIds.length === 0) return null;

    const response = await exe('LoadEntities', {
      entity: 'LifePolicy',
      fields: '[id],[code]',
      filter: `[id] IN (SELECT CAST([value] AS int) FROM OPENJSON('[${policyIds.join(',')}]'))`,
      noTracking: true
    });

    if (!response || response.ok === false) {
      throw new Error(response && response.msg ? response.msg : t('Policies could not be loaded.'));
    }

    return getRows(response).reduce((map, policy) => {
      const id = Number(policy && policy.id);
      const code = getTrimmedString(policy && policy.code);
      if (Number.isFinite(id) && id > 0 && code) map[id] = code;
      return map;
    }, {});
  }

  function getSupervisorPolicyCode(policyId) {
    return supervisorPolicyCodes[policyId] || policyId;
  }

  function renderSupervisorMovementValues(group, field) {
    const values = getSupervisorMovementValues(group, field);
    return values.length ? values.join(', ') : '-';
  }

  function getSupervisorMovementReferenceText(group) {
    const rawReference = group && group.concept !== undefined && group.concept !== null
      && String(group.concept).trim() !== ''
      ? String(group.concept)
      : '-';
    return rawReference !== '-' && rawReference.toUpperCase().includes('IW')
      ? t('Premium Payment')
      : rawReference;
  }

  function renderSupervisorMovementReference(group) {
    const reference = getSupervisorMovementReferenceText(group);
    if (reference === '-') return reference;

    return (
      <Tooltip title={reference}>
        <span className="cashier-supervisor-reference-cell">{reference}</span>
      </Tooltip>
    );
  }

  function renderSupervisorTransitPremiumReference(group) {
    const reference = getSupervisorMovementReferenceText(group);
    if (reference === '-') return reference;

    return (
      <Tooltip title={reference}>
        <span className="cashier-supervisor-transit-reference-cell">{reference}</span>
      </Tooltip>
    );
  }

  function getSupervisorAccountingReferences(group) {
    const references = [];
    const seen = new Set();
    const add = (entity, value) => {
      const id = Number(value);
      if (!Number.isFinite(id) || id <= 0) return;
      const key = `${entity}|${id}`;
      if (!seen.has(key)) {
        seen.add(key);
        references.push({ entity, entityId: id });
      }
    };

    const allocationIds = getSupervisorAllocationIds(group);
    if (allocationIds.length > 0) {
      allocationIds.forEach(id => add('ALLOCATION', id));
    } else {
      [group].concat(getSupervisorMovementChildren(group)).forEach(item => {
        add('Transfer', item && (item.id || item.transferId));
      });
    }

    return references;
  }

  function markSupervisorMovementsUnaccounted(rows) {
    return (Array.isArray(rows) ? rows : []).map(group => ({
      ...group,
      accounted: false
    }));
  }

  async function enrichSupervisorMovementsWithAccounting(groups) {
    const rows = Array.isArray(groups) ? groups : [];
    const references = rows.reduce((all, group) => all.concat(getSupervisorAccountingReferences(group)), []);
    const uniqueReferences = references.filter((reference, index, items) => items.findIndex(item =>
      item.entity === reference.entity && item.entityId === reference.entityId
    ) === index);

    if (uniqueReferences.length === 0) {
      return markSupervisorMovementsUnaccounted(rows);
    }

    const filters = uniqueReferences.reduce((parts, reference) => {
      const current = parts.find(item => item.entity === reference.entity);
      if (current) current.ids.push(reference.entityId);
      else parts.push({ entity: reference.entity, ids: [reference.entityId] });
      return parts;
    }, []).map(item => `[entity] = '${item.entity}' AND [entityId] IN (${item.ids.join(',')})`);

    const response = await exe('LoadEntities', {
      entity: '[Transaction]',
      fields: '[id],[entity],[entityId]',
      filter: filters.length > 1 ? `(${filters.join(' OR ')})` : filters[0],
      noTracking: true
    });

    if (!response || response.ok === false) {
      throw new Error(response && response.msg ? response.msg : t('Accounting entries could not be loaded.'));
    }

    const transactions = getRows(response);
    const transactionMap = transactions.reduce((map, transaction) => {
      const entity = String(transaction && transaction.entity || '').toUpperCase();
      const entityId = Number(transaction && transaction.entityId);
      if (!entity || !Number.isFinite(entityId) || entityId <= 0) return map;
      const key = `${entity}|${entityId}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(transaction);
      return map;
    }, new Map());

    return rows.map(group => {
      const linkedTransactions = getSupervisorAccountingReferences(group)
        .reduce((all, reference) => all.concat(transactionMap.get(`${reference.entity.toUpperCase()}|${reference.entityId}`) || []), [])
        .filter((transaction, index, items) => items.findIndex(item => item.id === transaction.id) === index);
      return {
        ...group,
        accounted: linkedTransactions.length > 0
      };
    });
  }

  function renderSupervisorMovementUser(group) {
    const values = [group].concat(getSupervisorMovementChildren(group))
      .map(item => String(item && item.user || '').trim())
      .filter(value => value);
    const uniqueValues = Array.from(new Set(values));
    if (uniqueValues.length === 0) return '-';

    const displayValues = uniqueValues.map(value => value.split('@')[0]);
    return (
      <Tooltip trigger={['click']} title={uniqueValues.join(', ')}>
        <span className="cashier-supervisor-user-email">
          {displayValues.join(', ')}
        </span>
      </Tooltip>
    );
  }

  function renderSupervisorPolicies(group) {
    const policies = getSupervisorPolicyIds(group);
    if (!policies.length) return '-';
    return (
      <div style={{ fontSize: 11, lineHeight: 1.2 }}>
        {policies.map(policyId => (
          <div key={policyId}>
            <Button
              type="link"
              size="small"
              style={{ padding: 0, height: 'auto', lineHeight: 1.2, fontSize: 11 }}
              onClick={() => window.open(`#/lifepolicy/${policyId}`, '_blank', 'noopener,noreferrer')}
            >
              {getSupervisorPolicyCode(policyId)}
            </Button>
          </div>
        ))}
      </div>
    );
  }

  function renderSupervisorMovementStatus(group) {
    const item = getSupervisorMovementFirst(group);
    const reverted = Boolean(item && (item.reversalDate || item.reversalOfId || item.reversed));
    return <Tag color={reverted ? 'error' : 'success'}>{t(reverted ? 'Reverted' : 'Executed')}</Tag>;
  }

  function renderSupervisorMovementDestination(group) {
    const accounts = getSupervisorDestinationAccounts(group);
    if (accounts.length > 0) {
      const labels = accounts.map(account => account.name || account.accNo || account.id);
      return (
        <Tooltip title={labels.join(', ')}>
          <div className="cashier-supervisor-destination-cell">
            {accounts.map((account, index) => {
              const label = account.name || account.accNo || account.id;
              const content = account.id > 0
                ? (
                  <Button
                    type="link"
                    size="small"
                    style={{ padding: 0, height: 'auto', lineHeight: 1.2, display: 'inline', maxWidth: '100%' }}
                    onClick={() => window.open(`#/account/${account.id}`, '_blank', 'noopener,noreferrer')}
                  >
                    {label}
                  </Button>
                )
                : label;

              return (
                <span key={`${account.id || account.accNo || label}-${index}`}>
                  {index > 0 ? ', ' : ''}{content}
                </span>
              );
            })}
          </div>
        </Tooltip>
      );
    }

    return renderSupervisorMovementValues(group, 'destinationAccountId');
  }

  function renderSupervisorCashDeskDetailDestination(item) {
    const account = item && item.DestinationAccount;
    const accountId = Number(account && (account.id || account.accountId) || item && item.destinationAccountId || 0);
    const label = getTrimmedString(
      account && (account.name || account.accNo)
      || item && item.destinationName
      || item && item.destination
      || item && item.destinationAccountId
      || ''
    );

    if (!label) return '-';

    const content = accountId > 0
      ? (
        <Button
          type="link"
          size="small"
          style={{ padding: 0, height: 'auto', lineHeight: 1.2, display: 'inline', maxWidth: '100%' }}
          onClick={() => window.open(`#/account/${accountId}`, '_blank', 'noopener,noreferrer')}
        >
          {label}
        </Button>
      )
      : label;

    return (
      <Tooltip title={label}>
        <span className="cashier-supervisor-destination-cell">{content}</span>
      </Tooltip>
    );
  }

  function getSupervisorPaymentMethodValues(group) {
    const values = [];
    const items = [group].concat(getSupervisorMovementChildren(group));

    items.forEach(item => {
      const splitPayments = item && Array.isArray(item.SplitPayments)
        ? item.SplitPayments
        : item && Array.isArray(item.splitPayments) ? item.splitPayments : [];
      splitPayments.forEach(payment => {
        const name = payment && (
          payment.paymentMethodName
          || (payment.PaymentMethod && payment.PaymentMethod.name)
          || payment.paymentMethod
        );
        if (name) {
          const code = String(name);
          values.push(supervisorPaymentMethodNames[code] || code);
        }
      });

      const directName = item && item.PaymentMethod && item.PaymentMethod.name;
      if (directName) values.push(String(directName));
      if (item && item.paymentMethodName) {
        const code = String(item.paymentMethodName);
        values.push(supervisorPaymentMethodNames[code] || code);
      }
      if (item && item.paymentMethod) {
        const code = String(item.paymentMethod);
        values.push(supervisorPaymentMethodNames[code] || code);
      }
    });

    return Array.from(new Set(values));
  }

  function loadSupervisorPaymentMethodCatalog() {
    exe('RepoPaymentMethodCatalog', {
      operation: 'GET',
      filter: null,
      include: null,
      size: 0,
      page: 0
    })
      .then(response => {
        if (!response || response.ok === false) return;
        const names = getRows(response).reduce((result, item) => {
          const code = getTrimmedString(item && item.code);
          const name = getTrimmedString(item && item.name);
          if (code && name) result[code] = name;
          return result;
        }, {});
        setSupervisorPaymentMethodNames(names);
      })
      .catch(() => {});
  }

  function getSupervisorPaymentMethodAbbreviation(value) {
    const normalized = String(value || '')
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase();

    if (normalized === 'CHEQUE') return 'CHE';
    if (normalized === 'TARJETA DE CREDITO') return 'TC';
    if (normalized === 'EFECTIVO') return 'EFE';

    return normalized.replace(/[^A-Z0-9]/g, '').slice(0, 3) || '-';
  }

  function renderSupervisorMovementPaymentMethods(group) {
    const values = getSupervisorPaymentMethodValues(group);
    if (values.length === 0) return '-';

    return (
      <Tooltip trigger={['click']} title={values.join(', ')}>
        <span className="cashier-supervisor-payment-methods">
          {values.map(getSupervisorPaymentMethodAbbreviation).join(', ')}
        </span>
      </Tooltip>
    );
  }

  function getSupervisorAllocationIds(group) {
    const values = [group].concat(getSupervisorMovementChildren(group))
      .map(item => Number(item && (item.allocationId || item.Allocation && item.Allocation.id) || 0))
      .filter(value => Number.isFinite(value) && value > 0);
    return Array.from(new Set(values));
  }

  function renderSupervisorAllocations(group) {
    const allocations = getSupervisorAllocationIds(group);
    if (!allocations.length) return '-';

    return allocations.map(allocationId => (
      <div key={allocationId}>
        <Button
          type="link"
          size="small"
          style={{ padding: 0, height: 'auto', lineHeight: 1.2, fontSize: 11 }}
          onClick={() => window.open(`#/allocation?id=${allocationId}`, '_blank', 'noopener,noreferrer')}
        >
          {allocationId}
        </Button>
      </div>
    ));
  }

  function getSupervisorAppliedInstallments(group) {
    const values = [];
    const items = [group].concat(getSupervisorMovementChildren(group));

    items.forEach(item => {
      const allocations = [item && item.Allocation, item && item.allocation]
        .filter(allocation => allocation);
      allocations.forEach(allocation => {
        const installments = allocation.InstallmentPremiums || allocation.installmentPremiums;
        if (Array.isArray(installments)) values.push(...installments);
      });

      const installments = item && (item.InstallmentPremiums || item.installmentPremiums);
      if (Array.isArray(installments)) values.push(...installments);
    });

    return values.filter((value, index, items) => items.findIndex(item =>
      (value && value.id && item && item.id === value.id) ||
      (value && !value.id && item && item.payPlanId === value.payPlanId && item.lifePolicyId === value.lifePolicyId)
    ) === index);
  }

  function getSupervisorCashDeskDetailRows(group) {
    const movements = getSupervisorMovementChildren(group);
    const installments = getSupervisorAppliedInstallments(group);
    const installmentsByPayPlanId = {};

    installments.forEach(installment => {
      const payPlanId = Number(installment && installment.payPlanId || 0);
      if (payPlanId > 0) installmentsByPayPlanId[String(payPlanId)] = installment;
    });

    return movements.map((movement, index) => {
      const reference = String(movement && (movement.reference || movement.concept) || '');
      const referenceMatch = reference.match(/\bREF\s*(\d+)\b/i);
      const referenceInstallment = referenceMatch
        ? installmentsByPayPlanId[referenceMatch[1]]
        : null;
      const positionalInstallment = !referenceInstallment && movements.length === installments.length
        ? installments[index]
        : null;
      const installment = referenceInstallment || positionalInstallment;
      const directPolicyId = Number(movement && movement.lifePolicyId || 0);
      const directPayPlanId = Number(movement && movement.payPlanId || 0);

      return {
        ...movement,
        detailLifePolicyId: directPolicyId > 0
          ? directPolicyId
          : Number(installment && installment.lifePolicyId || 0),
        detailPayPlanId: directPayPlanId > 0
          ? directPayPlanId
          : Number(installment && installment.payPlanId || 0),
        detailInstallment: installment || null
      };
    });
  }

  async function openInstallmentDetail(item) {
    if (!item || !item.detailInstallment) {
      message.info(t('Installment detail is not available.'));
      return;
    }

    setInstallmentDetailRecord(item);
    setInstallmentDetailVisible(true);

    const payPlanId = Number(item.detailPayPlanId || item.detailInstallment.payPlanId || 0);
    if (!Number.isFinite(payPlanId) || payPlanId <= 0) return;

    setInstallmentDetailPayPlanLoading(true);
    try {
      const response = await exe('LoadEntity', {
        entity: 'PayPlan',
        filter: `id = ${payPlanId}`,
        fields: '[id],[numberInYear],[dueDate]',
        noTracking: true
      });
      const payPlanRows = response && response.ok !== false ? getRows(response) : [];
      const payPlan = payPlanRows.length > 0 ? payPlanRows[0] : null;

      if (payPlan) {
        setInstallmentDetailRecord(current => {
          if (!current) return current;
          return {
            ...current,
            detailInstallment: {
              ...(current.detailInstallment || {}),
              ...payPlan
            }
          };
        });
      }
    } catch (error) {
      message.warning(t('Pay plan information could not be loaded.'));
    } finally {
      setInstallmentDetailPayPlanLoading(false);
    }
  }

  function renderPolicyIdLink(policyId) {
    const id = Number(policyId || 0);
    if (!Number.isFinite(id) || id <= 0) return '-';

    return (
      <Button
        type="link"
        size="small"
        style={{ padding: 0, height: 'auto', lineHeight: 1.2, fontSize: 11 }}
        onClick={() => window.open(`#/lifepolicy/${id}`, '_blank', 'noopener,noreferrer')}
      >
        {getSupervisorPolicyCode(id)}
      </Button>
    );
  }

  function renderPayPlanDetailLink(item) {
    const payPlanId = Number(item && (item.detailPayPlanId || getInstallmentPayPlanId(item.detailInstallment)) || 0);
    if (!Number.isFinite(payPlanId) || payPlanId <= 0) return '-';

    return (
      <Button
        type="link"
        size="small"
        style={{ padding: 0, height: 'auto', lineHeight: 1.2, fontSize: 11 }}
        onClick={() => openInstallmentDetail(item)}
      >
        {payPlanId}
      </Button>
    );
  }

  function getInstallmentPayPlanId(installment) {
    const value = installment && (
      installment.payPlanId ||
      installment.PayPlanId ||
      installment.payplanId ||
      installment.PayPlan && installment.PayPlan.id ||
      installment.payPlan && installment.payPlan.id
    );
    const payPlanId = Number(value || 0);
    return Number.isFinite(payPlanId) && payPlanId > 0 ? payPlanId : 0;
  }

  function getFirstNumericValue(source, fields) {
    for (let index = 0; index < fields.length; index += 1) {
      const value = source && source[fields[index]];
      const number = Number(value);
      if (value !== undefined && value !== null && value !== '' && Number.isFinite(number)) {
        return number;
      }
    }
    return null;
  }

  function getFirstTextValue(source, fields) {
    for (let index = 0; index < fields.length; index += 1) {
      const value = getTrimmedString(source && source[fields[index]]);
      if (value) return value;
    }
    return '';
  }

  function parseJsonValue(value) {
    if (!value) return null;
    if (typeof value !== 'string') return value;
    try {
      return JSON.parse(value);
    } catch (error) {
      return null;
    }
  }

  function getNestedInstallmentBreakdownRows(installment) {
    const candidates = [
      installment && installment.breakdown,
      installment && installment.Breakdown,
      installment && installment.desglose,
      installment && installment.Desglose,
      installment && installment.detail,
      installment && installment.Detail,
      installment && installment.jDetail,
      installment && installment.jBreakdown
    ];

    for (let index = 0; index < candidates.length; index += 1) {
      const parsed = parseJsonValue(candidates[index]);
      const rows = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object'
          ? Object.keys(parsed).map(key => ({ concept: key, amount: parsed[key] }))
          : [];

      const mappedRows = rows
        .map((row, rowIndex) => ({
          key: `nested-${index}-${rowIndex}`,
          concept: getFirstTextValue(row, ['concept', 'name', 'description', 'label', 'key']) || `${t('Item')} ${rowIndex + 1}`,
          amount: getFirstNumericValue(row, ['amount', 'value', 'moneyInAmount', 'premium', 'total'])
        }))
        .filter(row => row.amount !== null);

      if (mappedRows.length > 0) return mappedRows;
    }

    return [];
  }

  function getInstallmentBreakdownRows(record) {
    const installment = record && record.detailInstallment || {};
    const nestedRows = getNestedInstallmentBreakdownRows(installment);
    if (nestedRows.length > 0) return nestedRows;

    const movement = record || {};
    const rows = [
      {
        key: 'income',
        concept: t('Income'),
        amount: getFirstNumericValue(installment, ['moneyInAmount', 'incomeAmount', 'fromIncome', 'transferred'])
      },
      {
        key: 'transit',
        concept: t('From transit'),
        amount: getFirstNumericValue(installment, ['moneyTransitAmount', 'moneyFromTransit', 'transitAmount', 'fromTransit'])
      },
      {
        key: 'compensation',
        concept: t('Compensation'),
        amount: getFirstNumericValue(installment, ['moneyCompensation', 'moneyCompensationAmount', 'compensationAmount', 'compensation'])
      },
      {
        key: 'premium',
        concept: t('Premium'),
        amount: getFirstNumericValue(installment, ['premiumAmount', 'premium', 'appliedPremium'])
      },
      {
        key: 'complementary',
        concept: t('Supplementary premium'),
        amount: getFirstNumericValue(installment, ['complementaryAmount', 'moneyComplementary', 'supplementaryAmount', 'supplementary'])
      },
      {
        key: 'difference',
        concept: t('Difference'),
        amount: getFirstNumericValue(installment, ['difference', 'dif'])
      }
    ].filter(row => row.amount !== null);

    if (rows.length > 0) return rows;

    return [{
      key: 'amount',
      concept: t('Amount applied'),
      amount: getFirstNumericValue(installment, ['amount', 'minimum', 'moneyInAmount']) || Number(movement && movement.amount || 0)
    }];
  }

  function renderInstallmentDetailModalContent() {
    const record = installmentDetailRecord || {};
    const installment = record.detailInstallment || {};
    const summary = [
      { label: t('Policy'), value: renderPolicyIdLink(record.detailLifePolicyId || installment.lifePolicyId) },
      { label: t('Pay plan ID'), value: record.detailPayPlanId || installment.payPlanId || '-' },
      { label: t('Installment'), value: installment.numberInYear || installment.number || '-' },
      { label: t('Due date'), value: formatDate(installment.dueDate || installment.date) },
      { label: t('Currency'), value: installment.currency || record.currency || '-' },
      { label: t('Amount applied'), value: renderGridMoney(getFirstNumericValue(installment, ['moneyInAmount', 'amount', 'minimum']) || record.amount || 0) },
      { label: t('Reference'), value: getFirstTextValue(record, ['reference', 'concept']) || '-' },
      { label: t('Destination'), value: getFirstTextValue(record && record.DestinationAccount, ['name', 'accNo']) || getFirstTextValue(record, ['destinationName', 'destinationAccountId']) || '-' }
    ];

    const breakdownColumns = [
      { title: t('Concept'), dataIndex: 'concept', key: 'concept', width: '65%' },
      { title: t('Amount'), dataIndex: 'amount', key: 'amount', align: 'right', width: '35%', render: renderGridMoney }
    ];

    return (
      <div>
        {installmentDetailPayPlanLoading ? <Spin size="small" /> : null}
        <div className="cashier-supervisor-installment-section-title">{t('Installment information')}</div>
        <div className="cashier-supervisor-installment-detail-grid">
          {summary.map(item => (
            <div key={item.label} className="cashier-supervisor-installment-detail-item">
              <span className="cashier-supervisor-installment-detail-label">{item.label}</span>
              <span className="cashier-supervisor-installment-detail-value">{item.value}</span>
            </div>
          ))}
        </div>
        <div className="cashier-supervisor-installment-section-title">{t('Breakdown')}</div>
        <Table
          rowKey="key"
          columns={breakdownColumns}
          dataSource={getInstallmentBreakdownRows(record)}
          size="small"
          bordered
          pagination={false}
          tableLayout="fixed"
          className="cashier-supervisor-table cashier-supervisor-installment-menu-table"
        />
      </div>
    );
  }

  const paidPremiumInstallmentColumns = [
    { title: t('Installment'), key: 'installment', width: 90, align: 'center', render: (_, item) => item && (item.numberInYear || item.number || item.payPlanId) || '-' },
    {
      title: t('Policy ID'),
      key: 'policyId',
      width: 100,
      align: 'center',
      render: (_, item) => {
        const policyId = Number(item && item.lifePolicyId);
        return policyId > 0
          ? (
            <Button
              type="link"
              size="small"
              style={{ padding: 0, height: 'auto', fontSize: 11 }}
              onClick={() => window.open(`#/lifepolicy/${policyId}`, '_blank', 'noopener,noreferrer')}
            >
              {getSupervisorPolicyCode(policyId)}
            </Button>
          )
          : '-';
      }
    },
    { title: t('Due date'), dataIndex: 'dueDate', key: 'dueDate', width: 115, align: 'center', render: formatDate },
    {
      title: t('Amount applied'),
      key: 'amountApplied',
      width: 125,
      align: 'right',
      render: (_, item) => renderGridMoney(item && item.amount !== undefined && item.amount !== null
        ? item.amount
        : item && item.minimum !== undefined && item.minimum !== null ? item.minimum : 0)
    }
  ];

  function renderPaidPremiumSummary(group) {
    const installments = getSupervisorAppliedInstallments(group);
    const sortedInstallments = installments.slice().sort((first, second) => {
      const firstPolicyId = Number(first && first.lifePolicyId || 0);
      const secondPolicyId = Number(second && second.lifePolicyId || 0);
      if (firstPolicyId !== secondPolicyId) return firstPolicyId - secondPolicyId;

      const firstReference = Number(first && (first.id || first.payPlanId || first.numberInYear) || 0);
      const secondReference = Number(second && (second.id || second.payPlanId || second.numberInYear) || 0);
      return firstReference - secondReference;
    });
    const currencyValues = getSupervisorMovementValues(group, 'currency');
    const currency = currencyValues.length ? currencyValues[0] : '';

    return (
      <div className="cashier-supervisor-paid-premium-summary">
        <div className="cashier-supervisor-paid-premium-summary-title">
          {t('Installment Premiums')}:
        </div>
        {sortedInstallments.map((installment, index) => {
          const amount = Number(installment && installment.moneyInAmount !== undefined
            ? installment.moneyInAmount
            : 0) || 0;
          const policyId = Number(installment && installment.lifePolicyId || 0);
          const reference = installment && (installment.id || installment.payPlanId || installment.numberInYear);

          const payPlanItem = {
            ...group,
            detailInstallment: installment,
            detailLifePolicyId: policyId,
            detailPayPlanId: getInstallmentPayPlanId(installment)
          };

          return (
            <div key={`${reference || 'installment'}-${index}`} className="cashier-supervisor-paid-premium-summary-line">
              <span>{t('Ref')}:{reference || '-'}</span>
              <span>{t('Pay plan ID')}:{renderPayPlanDetailLink(payPlanItem)}</span>
              <span>{t('Amount')}:{formatMoney(amount)}</span>
              <span>{currency}</span>
              <span>{t('Policy')}:</span>
              {policyId > 0 ? (
                <Button
                  type="link"
                  size="small"
                  style={{ padding: 0, height: 'auto', lineHeight: 1.2, fontSize: 11 }}
                  onClick={() => window.open(`#/lifepolicy/${policyId}`, '_blank', 'noopener,noreferrer')}
                >
                  {getSupervisorPolicyCode(policyId)}
                </Button>
              ) : '-'}
            </div>
          );
        })}
        <div className="cashier-supervisor-paid-premium-summary-title cashier-supervisor-paid-premium-summary-complementary">
          {t('Supplementary Premiums')}:
        </div>
      </div>
    );
  }

  function renderSupervisorMovementIncomeTypes(group) {
    const values = getSupervisorMovementNames(group, 'IncomeType', 'name');
    return values.length ? values.join(', ') : renderSupervisorMovementValues(group, 'incomeType');
  }

  function renderSupervisorQuickSearchType(group) {
    const value = renderSupervisorMovementIncomeTypes(group);
    const displayValue = value || '-';

    return (
      <Tooltip title={displayValue} placement="topLeft">
        <span className="cashier-supervisor-quick-search-type-cell">{displayValue}</span>
      </Tooltip>
    );
  }

  function renderSupervisorAmountWithCurrency(group) {
    const item = getSupervisorMovementFirst(group);
    const amount = group && group.amount !== undefined && group.amount !== null
      ? group.amount
      : item && item.amount;
    const currencies = getSupervisorMovementValues(group, 'currency');
    const currency = currencies.length ? currencies[0] : '';
    const amountValue = Number(amount || 0);
    let className = 'cashier-grid-money-zero';
    if (Number.isFinite(amountValue) && amountValue > 0) className = 'cashier-grid-money-positive';
    if (Number.isFinite(amountValue) && amountValue < 0) className = 'cashier-grid-money-negative';
    return <span className={className}>{`${currency || '-'} ${formatMoney(amountValue)}`}</span>;
  }

  function getSupervisorMovementFilterValues() {
    const values = movementFilterForm.getFieldsValue();
    return {
      pending: values && values.pending === true,
      transferId: values && values.transferId,
      amount: values && values.amount,
      incomeType: values && values.incomeType
    };
  }

  function loadSupervisorMovementReports() {
    exe('RepoConfigProfile', { operation: 'GET', filter: null, size: 0, page: 0 })
      .then(response => {
        if (!response || response.ok === false) throw new Error(response && response.msg ? response.msg : t('Reports could not be loaded.'));
        const profile = getRows(response)[0] || {};
        let config = profile.configJson || profile.config || {};
        if (typeof config === 'string') {
          try { config = JSON.parse(config); } catch (error) { config = {}; }
        }
        const reports = config && config.Cashier && Array.isArray(config.Cashier.reports) ? config.Cashier.reports : [];
        setMovementReports(reports.filter(report => report && report.name && report.report));
      })
      .catch(error => {
        setMovementReports([]);
        message.error(error && error.message ? error.message : String(error));
      });
  }

  function loadSupervisorMovementIncomeTypes() {
    exe('RepoIncomeTypeCatalog', { operation: 'GET' })
      .then(response => {
        if (!response || response.ok === false) throw new Error(response && response.msg ? response.msg : t('Income types could not be loaded.'));
        setMovementIncomeTypes(getRows(response).map(item => ({
          value: item && item.code,
          label: getTrimmedString(item && (item.name || item.code))
        })).filter(item => item.value !== undefined && item.value !== null && item.value !== ''));
      })
      .catch(error => {
        setMovementIncomeTypes([]);
        message.error(error && error.message ? error.message : String(error));
      });
  }

  function loadSupervisorMovements(params = {}) {
    const workspaceId = Number(params.workspaceId || (selectedCashierRow && selectedCashierRow.id));
    if (!Number.isFinite(workspaceId) || workspaceId <= 0) {
      setMovementRows([]);
      setMovementTotal(0);
      return;
    }

    const pagination = params.pagination || movementPagination;
    const filters = params.filters || movementFilters;
    const rawMinAmount = filters && filters.minAmount;
    const rawMaxAmount = filters && filters.maxAmount;
    const minAmount = Number(rawMinAmount);
    const maxAmount = Number(rawMaxAmount);
    const hasMinAmount = rawMinAmount !== undefined && rawMinAmount !== null && rawMinAmount !== '' && Number.isFinite(minAmount);
    const hasMaxAmount = rawMaxAmount !== undefined && rawMaxAmount !== null && rawMaxAmount !== '' && Number.isFinite(maxAmount);
    const transferId = Number(filters && filters.transferId);
    const incomeType = getTrimmedString(filters && filters.incomeType);

    setMovementLoading(true);
    exe('ExeChain', {
      chain: 'cmdFilterCashierTransfer',
      context: JSON.stringify({
        workspaceId: workspaceId,
        groupByAllocation: true,
        size: Number(pagination.pageSize) || 15,
        page: Math.max((Number(pagination.current) || 1) - 1, 0),
        currency: null,
        allocated: null,
        external: null,
        executed: filters && filters.pending === true ? false : null,
        concept: null,
        minAmount: hasMinAmount ? minAmount : null,
        maxAmount: hasMaxAmount ? maxAmount : null,
        month: null,
        claimPaymentId: null,
        allocationId: null,
        fromDate: null,
        toDate: null,
        id: Number.isInteger(transferId) && transferId > 0 ? transferId : null,
        paymentMethod: null,
        incomeType: incomeType || null,
        policy: getTrimmedString(filters && filters.policy) || null,
        payerId: Number(filters && filters.payerId) > 0 ? Number(filters.payerId) : null,
        payerName: getTrimmedString(filters && filters.payerName) || null,
        paged: true
      })
    })
      .then(response => {
        if (!response || response.ok === false) throw new Error(response && response.msg ? response.msg : t('Movements could not be loaded.'));
        const pagedResult = getPagedChainResult(response);
        const rows = pagedResult.rows.filter(group => !(filters && filters.pending === true && getSupervisorMovementFirst(group).reversalDate));
        loadSupervisorPolicyCodes(rows).catch(() => {});
        const baseRows = markSupervisorMovementsUnaccounted(rows);
        const selectedGroup = params.selectedMovementId
          ? rows.find(group => [group].concat(getSupervisorMovementChildren(group))
            .some(item => String(item && item.id) === String(params.selectedMovementId)))
          : null;
        const selectedRowKey = selectedGroup && selectedGroup.id
          ? selectedGroup.id
          : params.selectedMovementId;
        setMovementRows(baseRows);
        setMovementTotal(pagedResult.total);
        setMovementPagination({ current: Number(pagination.current) || 1, pageSize: Number(pagination.pageSize) || 15 });
        setMovementSelectedRowKeys(selectedRowKey ? [selectedRowKey] : []);
        loadedSupervisorTabsRef.current[`${workspaceId}:details`] = true;
        return enrichSupervisorMovementsWithAccounting(rows)
          .then(enrichedRows => setMovementRows(enrichedRows))
          .catch(() => setMovementRows(baseRows));
      })
      .catch(error => {
        setMovementRows([]);
        setMovementTotal(0);
        setMovementSelectedRowKeys([]);
        message.error(error && error.message ? error.message : String(error));
      })
      .finally(() => {
        setMovementLoading(false);
        if (params.selectedMovementId) {
          setQuickSearchMovementNavigationLoading(false);
        }
      });
  }

  function searchQuickSearchPayers(value) {
    const text = getTrimmedString(value);
    if (quickSearchPayerSearchTimeoutRef.current) {
      clearTimeout(quickSearchPayerSearchTimeoutRef.current);
    }

    const numericId = /^\d+$/.test(text) && text.length > 0;
    if ((!numericId && text.length < 3) || text.length === 0) {
      setQuickSearchPayerOptions([]);
      setQuickSearchPayerLoading(false);
      return;
    }

    quickSearchPayerSearchTimeoutRef.current = setTimeout(() => {
      setQuickSearchPayerLoading(true);
      const escaped = escapeSqlString(text);
      const filter = numericId
        ? `id=${Number(text)}`
        : `(name like N'${escaped}%' OR surname1 like N'${escaped}%' OR surname2 like N'${escaped}%' OR cnp like N'${escaped}%' OR nif like N'${escaped}%')`;

      exe('LoadEntities', {
        entity: 'Contact',
        fields: 'id,name,surname1,surname2,cnp,nif,isPerson',
        filter,
        noTracking: true
      })
        .then(response => {
          if (!response || response.ok === false) {
            throw new Error(response && response.msg ? response.msg : t('Payers could not be loaded.'));
          }
          const options = getRows(response).map(item => {
            const firstName = getTrimmedString(item && item.name);
            const surname1 = getTrimmedString(item && item.surname1);
            const surname2 = getTrimmedString(item && item.surname2);
            const name = [firstName, surname1, surname2].filter(value => value).join(' ');
            const identification = getTrimmedString(item && (item.cnp || item.nif));
            const id = Number(item && item.id);
            return {
              value: id,
              id,
              name: name || String(id),
              identification
            };
          }).filter(item => Number.isFinite(item.id) && item.id > 0);
          setQuickSearchPayerOptions(options);
        })
        .catch(error => {
          setQuickSearchPayerOptions([]);
          message.error(error && error.message ? error.message : String(error));
        })
        .finally(() => setQuickSearchPayerLoading(false));
    }, 350);
  }

  function searchMovementPayers(value) {
    const searchText = getTrimmedString(value);
    const isNumericId = /^\d+$/.test(searchText);

    if (movementPayerSearchTimeoutRef.current) {
      clearTimeout(movementPayerSearchTimeoutRef.current);
      movementPayerSearchTimeoutRef.current = null;
    }

    if ((!isNumericId && searchText.length < 3) || !searchText) {
      setMovementPayerOptions([]);
      setMovementPayerLoading(false);
      return;
    }

    movementPayerSearchTimeoutRef.current = setTimeout(() => {
      const escaped = escapeSqlString(searchText);
      const filter = isNumericId
        ? `[id] = ${Number(searchText)}`
        : `(([name] LIKE N'%${escaped}%') OR ([surname1] LIKE N'%${escaped}%') OR ([surname2] LIKE N'%${escaped}%') OR ([cnp] LIKE N'%${escaped}%') OR ([nif] LIKE N'%${escaped}%'))`;

      setMovementPayerLoading(true);
      exe('GetContacts', { operation: 'GET', filter: filter, size: 15 })
        .then(response => {
          if (!response || response.ok === false) {
            throw new Error(response && response.msg ? response.msg : t('Payers could not be loaded.'));
          }

          const options = getRows(response).map(contact => {
            const name = getTrimmedString(contact && (contact.FullName || contact.fullName || [
              contact.name,
              contact.surname1,
              contact.surname2
            ].filter(Boolean).join(' ')));
            const identifier = getTrimmedString(contact && (contact.cnp || contact.nif || contact.passport));
            const id = Number(contact && contact.id);
            return {
              value: id,
              id: id,
              name: name || String(id),
              identifier: identifier
            };
          }).filter(item => Number.isFinite(item.id) && item.id > 0);

          setMovementPayerOptions(options);
        })
        .catch(error => {
          setMovementPayerOptions([]);
          message.error(error && error.message ? error.message : String(error));
        })
        .finally(() => setMovementPayerLoading(false));
    }, 350);
  }

  function searchSupervisorStatementPolicies(value) {
    const text = getTrimmedString(value);

    if (supervisorPolicySearchTimeoutRef.current) {
      clearTimeout(supervisorPolicySearchTimeoutRef.current);
      supervisorPolicySearchTimeoutRef.current = null;
    }

    if (!text) {
      setSupervisorPolicyOptions([]);
      setSupervisorPolicyLoading(false);
      return;
    }

    supervisorPolicySearchTimeoutRef.current = setTimeout(() => {
      const escaped = escapeSqlString(text);
      const isNumeric = /^\d+$/.test(text);
      const filter = isNumeric
        ? `[activeDate] IS NOT NULL AND ([id] = ${Number(text)} OR [code] LIKE N'%${escaped}%')`
        : `[activeDate] IS NOT NULL AND [code] LIKE N'%${escaped}%'`;

      setSupervisorPolicyLoading(true);
      exe('RepoLifePolicy', {
        operation: 'GET',
        filter,
        fields: 'id,code,start,end',
        size: 15
      })
        .then(response => {
          if (!response || response.ok === false) {
            throw new Error(response && response.msg ? response.msg : t('Policies could not be loaded.'));
          }

          const options = getRows(response).map(policy => {
            const id = Number(policy && policy.id);
            const code = getTrimmedString(policy && policy.code);
            return {
              value: id,
              policyCode: code || String(id),
              validity: `${formatDate(policy && policy.start)} - ${formatDate(policy && policy.end)}`
            };
          }).filter(item => Number.isFinite(item.value) && item.value > 0);

          setSupervisorPolicyOptions(options);
        })
        .catch(error => {
          setSupervisorPolicyOptions([]);
          message.error(error && error.message ? error.message : String(error));
        })
        .finally(() => setSupervisorPolicyLoading(false));
    }, 350);
  }

  function buildQuickSearchFilter(filters) {
    const conditions = ['transferWorkspaceId IS NOT NULL'];
    const transferId = Number(filters && filters.transferId);
    const incomeType = getTrimmedString(filters && filters.incomeType);
    const rawMinAmount = filters && filters.minAmount;
    const rawMaxAmount = filters && filters.maxAmount;
    const minAmount = Number(rawMinAmount);
    const maxAmount = Number(rawMaxAmount);
    const dateFrom = formatDateForFilter(filters && filters.dateFrom);
    const dateTo = formatDateForFilter(filters && filters.dateTo);
    const payerId = Number(filters && filters.payerId);
    const payerName = escapeSqlString(filters && filters.payerName);

    if (Number.isInteger(transferId) && transferId > 0) {
      conditions.push(`id=${transferId}`);
    }
    if (incomeType) {
      conditions.push(`incomeType='${escapeSqlString(incomeType)}'`);
    }
    if (rawMinAmount !== undefined && rawMinAmount !== null && rawMinAmount !== '' && Number.isFinite(minAmount)) {
      conditions.push(`[amount] >= ${minAmount}`);
    }
    if (rawMaxAmount !== undefined && rawMaxAmount !== null && rawMaxAmount !== '' && Number.isFinite(maxAmount)) {
      conditions.push(`[amount] <= ${maxAmount}`);
    }
    if (dateFrom) {
      conditions.push(`[date] >= '${dateFrom}'`);
    }
    if (dateTo) {
      conditions.push(`[date] <= '${dateTo}T23:59:59'`);
    }
    if (Number.isInteger(payerId) && payerId > 0) {
      const payerConditions = [`[jIncomeTypeForm] LIKE N'%${payerId}%'`];
      if (payerName) {
        payerConditions.push(`[jIncomeTypeForm] LIKE N'%${payerName}%'`);
      }
      conditions.push(`(${payerConditions.join(' OR ')})`);
    }

    return conditions.join(' AND ');
  }

  function loadSupervisorQuickSearch(params = {}) {
    const pagination = params.pagination || quickSearchPagination;
    const filters = params.filters || quickSearchFilters;
    const pageSize = Number(pagination && pagination.pageSize) || 25;
    const currentPage = Number(pagination && pagination.current) || 1;

    setQuickSearchLoading(true);
    setQuickSearchSelectedRowKey(null);
    loadSupervisorTransferPage({
      filter: buildQuickSearchFilter(filters),
      include: ['SplitPayments', 'IncomeType', 'DestinationAccount', 'Allocation', 'Allocation.InstallmentPremiums'],
      pageSize,
      currentPage,
      errorMessage: t('Movements could not be loaded.')
    })
      .then(result => {
        const rows = result.rows;
        loadSupervisorPolicyCodes(rows).catch(() => {});
        setQuickSearchRows(rows);
        setQuickSearchTotal(result.total);
        setQuickSearchPagination({ current: currentPage, pageSize });
      })
      .catch(error => {
        setQuickSearchRows([]);
        setQuickSearchTotal(0);
        message.error(error && error.message ? error.message : String(error));
      })
      .finally(() => setQuickSearchLoading(false));
  }

  async function goToSupervisorQuickSearchMovement() {
    const selectedGroup = quickSearchRows.find(row => String(row && row.id) === String(quickSearchSelectedRowKey));
    if (!selectedGroup) {
      message.warning(t('Select a movement first.'));
      return;
    }

    const selectedMovement = getSupervisorMovementFirst(selectedGroup);
    const transferId = Number(selectedMovement && selectedMovement.id || selectedGroup.id);
    const workspaceId = Number(
      selectedGroup.transferWorkspaceId
      || (selectedMovement && selectedMovement.transferWorkspaceId)
      || selectedGroup.workspaceId
      || (selectedMovement && selectedMovement.workspaceId)
    );
    if (!Number.isFinite(transferId) || transferId <= 0 || !Number.isFinite(workspaceId) || workspaceId <= 0) {
      message.warning(t('The selected movement has no valid cash desk.'));
      return;
    }

    setQuickSearchMovementNavigationLoading(true);
    try {
      const workspaceResponse = await exe('RepoTransferWorkspace', {
        operation: 'GET',
        include: ['Branch'],
        filter: `id=${workspaceId}`,
        size: 1,
        page: 0
      });
      if (!workspaceResponse || workspaceResponse.ok === false) {
        throw new Error(workspaceResponse && workspaceResponse.msg ? workspaceResponse.msg : t('Cash desk could not be loaded.'));
      }

      const cashDesk = normalizeRows(workspaceResponse)[0];
      if (!cashDesk) {
        throw new Error(t('Cash desk could not be loaded.'));
      }

      const pageSize = Number(movementPagination.pageSize) || 25;
      const targetPage = 1;
      const navigationFilters = { ...movementFilters, transferId };

      movementFilterForm.setFieldsValue({ transferId });
      supervisorMovementNavigationRef.current = {
        workspaceId,
        page: targetPage,
        transferId,
        filters: navigationFilters
      };
      loadedSupervisorTabsRef.current[`${workspaceId}:details`] = false;
      setMovementFilters(navigationFilters);
      setSelectedCashierRow(cashDesk);
      setActiveTab('details');

      if (selectedCashierRow && Number(selectedCashierRow.id) === workspaceId && activeTab === 'details') {
        supervisorMovementNavigationRef.current = null;
        loadSupervisorMovements({
          workspaceId,
          pagination: { current: targetPage, pageSize },
          filters: navigationFilters,
          selectedMovementId: transferId
        });
      } else {
        message.success(t('Movement located in the cash desk details.'));
      }
    } catch (error) {
      supervisorMovementNavigationRef.current = null;
      setQuickSearchMovementNavigationLoading(false);
      message.error(error && error.message ? error.message : String(error));
    }
  }

  async function exportSupervisorQuickSearch() {
    if (!quickSearchRows.length) {
      message.info(t('There are no records to export.'));
      return;
    }

    setQuickSearchExportLoading(true);
    try {
      if (!await ensureSupervisorExcelLibrary()) {
        throw new Error(t('Excel export is not available.'));
      }

      const exportResponse = await exe('RepoTransfer', {
        operation: 'GET',
        filter: buildQuickSearchFilter(quickSearchFilters),
        include: ['SplitPayments', 'IncomeType', 'DestinationAccount', 'Allocation', 'Allocation.InstallmentPremiums'],
        size: Math.max(Number(quickSearchTotal) || 0, quickSearchRows.length),
        page: 0
      });

      if (!exportResponse || exportResponse.ok === false) {
        throw new Error(exportResponse && exportResponse.msg ? exportResponse.msg : t('Movements could not be loaded.'));
      }

      const exportPolicyCodes = await fetchSupervisorPolicyCodes(getRows(exportResponse)).catch(() => ({}));
      const exportRows = getRows(exportResponse).map(group => {
        const item = getSupervisorMovementFirst(group);
        return {
          [t('ID')]: item.id || group.id || '',
          [t('Date')]: formatDate(group.date || item.date),
          [t('Status')]: item.reversalDate || item.reversalOfId || item.reversed
            ? t('Reverted')
            : t('Executed'),
          [t('Origin')]: getSupervisorMovementValues(group, 'sourceExternal').join(', '),
          [t('Destination')]: getSupervisorExportDestination(group),
          [t('Reference')]: getSupervisorMovementReferenceText(group),
          [t('Received')]: Number(item.amount || 0),
          [t('Amount')]: Number(group.amount || item.amount || 0),
          [t('Currency')]: getSupervisorMovementValues(group, 'currency').join(', '),
          [t('Payment method')]: getSupervisorPaymentMethodValues(group).join(', '),
          [t('Type')]: getSupervisorMovementNames(group, 'IncomeType', 'name').join(', ') || getSupervisorMovementValues(group, 'incomeType').join(', '),
          [t('Policy')]: getSupervisorPolicyIds(group).map(policyId => exportPolicyCodes[policyId] || getSupervisorPolicyCode(policyId)).join(', '),
          [t('Cashier ID')]: group.transferWorkspaceId || item.transferWorkspaceId || '',
          [t('User')]: getSupervisorMovementValues(group, 'user').join(', '),
          [t('Allocation')]: getSupervisorAllocationIds(group).join(', ')
        };
      });

      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet(exportRows);
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Quick search');
      XLSX.writeFile(workbook, `quick-search-${Date.now()}.xlsx`);
    } catch (error) {
      message.error(error && error.message ? error.message : String(error));
    } finally {
      setQuickSearchExportLoading(false);
    }
  }

  function loadSupervisorPaidPremiums(params = {}) {
    const workspaceId = Number(selectedCashierRow && selectedCashierRow.id);
    if (!Number.isFinite(workspaceId) || workspaceId <= 0) {
      setPaidPremiumRows([]);
      setPaidPremiumTotal(0);
      setPaidPremiumSelectedRowKey(null);
      return;
    }

    const pagination = params.pagination || paidPremiumPagination;
    setPaidPremiumLoading(true);
    exe('FilterTransfer', {
      workspaceId,
      groupByAllocation: true,
      size: Number(pagination.pageSize) || 15,
      page: Math.max((Number(pagination.current) || 1) - 1, 0),
      currency: null,
      allocated: true,
      external: null,
      executed: true,
      concept: null,
      minAmount: null,
      maxAmount: null,
      month: null,
      claimPaymentId: null,
      allocationId: null,
      fromDate: null,
      toDate: null,
      id: null,
      paymentMethod: null,
      incomeType: null
    })
      .then(response => {
        if (!response || response.ok === false) throw new Error(response && response.msg ? response.msg : t('Paid premiums could not be loaded.'));
        const rows = getRows(response).filter(group => getSupervisorAllocationIds(group).length > 0);
        loadSupervisorPolicyCodes(rows).catch(() => {});
        setPaidPremiumRows(rows);
        setPaidPremiumSelectedRowKey(currentKey => rows.some(row => String(row.id) === String(currentKey)) ? currentKey : null);
        setPaidPremiumTotal(getResponseTotal(response, rows));
        setPaidPremiumPagination({ current: Number(pagination.current) || 1, pageSize: Number(pagination.pageSize) || 15 });
        loadedSupervisorTabsRef.current[`${workspaceId}:premiums`] = true;
      })
      .catch(error => {
        setPaidPremiumRows([]);
        setPaidPremiumTotal(0);
        setPaidPremiumSelectedRowKey(null);
        message.error(error && error.message ? error.message : String(error));
      })
      .finally(() => setPaidPremiumLoading(false));
  }

  function loadSupervisorTransitPremiums(params = {}) {
    const workspaceId = Number(selectedCashierRow && selectedCashierRow.id);
    if (!Number.isFinite(workspaceId) || workspaceId <= 0) {
      setTransitPremiumRows([]);
      setTransitPremiumTotal(0);
      return;
    }

    const pagination = params.pagination || transitPremiumPagination;
    const pageSize = Number(pagination.pageSize) || 25;
    const currentPage = Number(pagination.current) || 1;
    setTransitPremiumLoading(true);

    loadSupervisorTransferPage({
      filter: `transferWorkspaceId = ${workspaceId} AND [status] = 1 AND [executed] = 1 AND EXISTS (SELECT 1 FROM IncomeTypeCatalog it WHERE it.code = [Transfer].incomeType AND it.internalType IN ('TRANSIT', 'DEPOPAYMENT', 'REFUND'))`,
      include: ['SplitPayments', 'IncomeType', 'DestinationAccount'],
      pageSize,
      currentPage,
      errorMessage: t('Transit premiums could not be loaded.')
    })
      .then(result => {
        const rows = result.rows;
        loadSupervisorPolicyCodes(rows).catch(() => {});
        setTransitPremiumRows(rows);
        setTransitPremiumTotal(result.total);
        setTransitPremiumPagination({ current: currentPage, pageSize: pageSize });
        loadedSupervisorTabsRef.current[`${workspaceId}:transit-premiums`] = true;
      })
      .catch(error => {
        setTransitPremiumRows([]);
        setTransitPremiumTotal(0);
        message.error(error && error.message ? error.message : String(error));
      })
      .finally(() => setTransitPremiumLoading(false));
  }

  function loadSupervisorBankDeposits(params = {}) {
    const workspaceId = Number(selectedCashierRow && selectedCashierRow.id);
    if (!Number.isFinite(workspaceId) || workspaceId <= 0) {
      setBankDepositRows([]);
      setBankDepositTotal(0);
      return;
    }

    const pagination = params.pagination || bankDepositPagination;
    const pageSize = Number(pagination.pageSize) || 25;
    const currentPage = Number(pagination.current) || 1;
    setBankDepositLoading(true);

    loadSupervisorTransferPage({
      filter: `transferWorkspaceId = ${workspaceId} AND [status] = 1 AND [executed] = 1 AND EXISTS (SELECT 1 FROM IncomeTypeCatalog it WHERE it.code = [Transfer].incomeType AND it.internalType LIKE 'DEPOSIT%')`,
      include: ['SplitPayments', 'IncomeType', 'DestinationAccount'],
      pageSize,
      currentPage,
      errorMessage: t('Bank deposits could not be loaded.')
    })
      .then(result => {
        const rows = result.rows;
        loadSupervisorPolicyCodes(rows).catch(() => {});
        setBankDepositRows(rows);
        setBankDepositTotal(result.total);
        setBankDepositPagination({ current: currentPage, pageSize: pageSize });
        loadedSupervisorTabsRef.current[`${workspaceId}:bank-deposits`] = true;
      })
      .catch(error => {
        setBankDepositRows([]);
        setBankDepositTotal(0);
        message.error(error && error.message ? error.message : String(error));
      })
      .finally(() => setBankDepositLoading(false));
  }

  // One page of transfers, newest id first, with the full count. RepoTransfer GET
  // with size pages in no fixed order, so the ids of the page are read first.
  async function loadSupervisorTransferPage(options) {
    const pageSize = Number(options.pageSize) || 25;
    const offset = Math.max((Number(options.currentPage) || 1) - 1, 0) * pageSize;
    const responses = await Promise.all([
      exe('LoadEntities', {
        entity: '[Transfer]',
        fields: 'COUNT(*) AS [total]',
        filter: options.filter,
        noTracking: true
      }),
      exe('LoadEntities', {
        entity: '[Transfer]',
        fields: '[id]',
        filter: `${options.filter} ORDER BY [id] DESC OFFSET ${offset} ROWS FETCH NEXT ${pageSize} ROWS ONLY`,
        noTracking: true
      })
    ]);
    const failed = responses.find(response => !response || response.ok === false);
    if (failed !== undefined) {
      throw new Error(failed && failed.msg ? failed.msg : options.errorMessage);
    }

    const countRow = getRows(responses[0])[0];
    const total = Number(countRow && countRow.total) || 0;
    const ids = getRows(responses[1])
      .map(item => Number(item && item.id))
      .filter(id => Number.isInteger(id) && id > 0);
    if (ids.length === 0) return { rows: [], total };

    const response = await exe('RepoTransfer', {
      operation: 'GET',
      filter: `[id] IN (${ids.join(',')})`,
      include: options.include,
      size: 0,
      page: 0
    });
    if (!response || response.ok === false) {
      throw new Error(response && response.msg ? response.msg : options.errorMessage);
    }

    return { rows: getRows(response), total };
  }

  async function ensureSupervisorExcelLibrary() {
    if (typeof XLSX !== 'undefined') return true;

    const response = await exe('ExeChain', {
      chain: 'cmdLoadLibrariesGroupedBordereau',
      context: '{}'
    });
    const libraries = response && response.outData ? response.outData : {};
    const xlsxLibrary = libraries.XLSX || libraries.xlsx || libraries.xlsxJs;

    if (typeof xlsxLibrary === 'string') {
      eval(xlsxLibrary);
    } else if (xlsxLibrary) {
      window.XLSX = xlsxLibrary;
    }

    return typeof XLSX !== 'undefined';
  }

  function getSupervisorExportDestination(group) {
    return getSupervisorDestinationAccounts(group)
      .map(account => account.name || account.accNo || account.id)
      .join(', ');
  }

  async function exportPaidPremiums() {
    if (!paidPremiumRows.length) {
      message.info(t('There are no records to export.'));
      return;
    }

    setPaidPremiumExportLoading(true);
    try {
      if (!await ensureSupervisorExcelLibrary()) {
        throw new Error(t('Excel export is not available.'));
      }

      const exportRows = paidPremiumRows.map(group => {
        const item = getSupervisorMovementFirst(group);
        return {
          [t('ID')]: item.id || group.id || '',
          [t('Date')]: formatDate(group.date || item.date),
          [t('Status')]: item.reversalDate || item.reversalOfId || item.reversed
            ? t('Reverted')
            : t('Executed'),
          [t('Origin')]: getSupervisorMovementValues(group, 'sourceExternal').join(', '),
          [t('Destination')]: getSupervisorExportDestination(group),
          [t('Reference')]: getSupervisorMovementReferenceText(group),
          [t('Received')]: Number(item.amount || 0),
          [t('Amount')]: Number(group.amount || item.amount || 0),
          [t('Currency')]: getSupervisorMovementValues(group, 'currency').join(', '),
          [t('Payment method')]: getSupervisorPaymentMethodValues(group).join(', '),
          [t('Type')]: getSupervisorMovementNames(group, 'IncomeType', 'name').join(', ') || getSupervisorMovementValues(group, 'incomeType').join(', '),
          [t('Policy')]: getSupervisorPolicyIds(group).map(getSupervisorPolicyCode).join(', '),
          [t('Cashier ID')]: group.transferWorkspaceId || item.transferWorkspaceId || '',
          [t('User')]: getSupervisorMovementValues(group, 'user').join(', '),
          [t('Allocation')]: getSupervisorAllocationIds(group).join(', ')
        };
      });

      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet(exportRows);
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Paid premiums');
      XLSX.writeFile(workbook, `paid-premiums-${Date.now()}.xlsx`);
    } catch (error) {
      message.error(error && error.message ? error.message : String(error));
    } finally {
      setPaidPremiumExportLoading(false);
    }
  }

  async function exportBankDeposits() {
    if (!bankDepositRows.length) {
      message.info(t('There are no records to export.'));
      return;
    }

    setBankDepositExportLoading(true);
    try {
      if (!await ensureSupervisorExcelLibrary()) {
        throw new Error(t('Excel export is not available.'));
      }

      const exportRows = bankDepositRows.map(group => {
        const item = getSupervisorMovementFirst(group);
        return {
          [t('ID')]: item.id || group.id || '',
          [t('Date')]: formatDate(group.date || item.date),
          [t('Origin')]: getSupervisorMovementValues(group, 'sourceExternal').join(', '),
          [t('Destination')]: getSupervisorExportDestination(group),
          [t('Reference')]: getSupervisorMovementReferenceText(group),
          [t('Amount')]: Number(group.amount || item.amount || 0),
          [t('Currency')]: getSupervisorMovementValues(group, 'currency').join(', '),
          [t('Payment method')]: getSupervisorPaymentMethodValues(group).join(', '),
          [t('Type')]: getSupervisorMovementNames(group, 'IncomeType', 'name').join(', ') || getSupervisorMovementValues(group, 'incomeType').join(', '),
          [t('User')]: getSupervisorMovementValues(group, 'user').join(', ')
        };
      });

      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet(exportRows);
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Bank deposits');
      XLSX.writeFile(workbook, `bank-deposits-${Date.now()}.xlsx`);
    } catch (error) {
      message.error(error && error.message ? error.message : String(error));
    } finally {
      setBankDepositExportLoading(false);
    }
  }

  async function exportTransitPremiums() {
    if (!transitPremiumRows.length) {
      message.info(t('There are no records to export.'));
      return;
    }

    setTransitPremiumExportLoading(true);
    try {
      if (!await ensureSupervisorExcelLibrary()) {
        throw new Error(t('Excel export is not available.'));
      }

      const exportRows = transitPremiumRows.map(group => {
        const item = getSupervisorMovementFirst(group);
        return {
          [t('ID')]: item.id || group.id || '',
          [t('Date')]: formatDate(group.date || item.date),
          [t('Status')]: item.reversalDate || item.reversalOfId || item.reversed
            ? t('Reverted')
            : t('Executed'),
          [t('Origin')]: getSupervisorMovementValues(group, 'sourceExternal').join(', '),
          [t('Destination')]: getSupervisorExportDestination(group),
          [t('Reference')]: getSupervisorMovementReferenceText(group),
          [t('Amount')]: Number(group.amount || item.amount || 0),
          [t('Currency')]: getSupervisorMovementValues(group, 'currency').join(', '),
          [t('Payment method')]: getSupervisorPaymentMethodValues(group).join(', '),
          [t('Type')]: getSupervisorMovementNames(group, 'IncomeType', 'name').join(', ') || getSupervisorMovementValues(group, 'incomeType').join(', '),
          [t('User')]: getSupervisorMovementValues(group, 'user').join(', ')
        };
      });

      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet(exportRows);
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Transit premiums');
      XLSX.writeFile(workbook, `transit-premiums-${Date.now()}.xlsx`);
    } catch (error) {
      message.error(error && error.message ? error.message : String(error));
    } finally {
      setTransitPremiumExportLoading(false);
    }
  }

  async function exportSupervisorMovements() {
    if (!movementRows.length) {
      message.info(t('There are no records to export.'));
      return;
    }

    setMovementExportLoading(true);
    try {
      if (!await ensureSupervisorExcelLibrary()) {
        throw new Error(t('Excel export is not available.'));
      }

      const workspaceId = Number(selectedCashierRow && selectedCashierRow.id);
      const filters = movementFilters || {};
      const rawMinAmount = filters.minAmount;
      const rawMaxAmount = filters.maxAmount;
      const minAmount = Number(rawMinAmount);
      const maxAmount = Number(rawMaxAmount);
      const hasMinAmount = rawMinAmount !== undefined && rawMinAmount !== null && rawMinAmount !== '' && Number.isFinite(minAmount);
      const hasMaxAmount = rawMaxAmount !== undefined && rawMaxAmount !== null && rawMaxAmount !== '' && Number.isFinite(maxAmount);
      const transferId = Number(filters.transferId);
      const exportContext = {
          workspaceId,
          groupByAllocation: true,
          currency: null,
          allocated: null,
          external: null,
          executed: filters.pending === true ? false : null,
          concept: null,
          minAmount: hasMinAmount ? minAmount : null,
          maxAmount: hasMaxAmount ? maxAmount : null,
          month: null,
          claimPaymentId: null,
          allocationId: null,
          fromDate: null,
          toDate: null,
          id: Number.isInteger(transferId) && transferId > 0 ? transferId : null,
          paymentMethod: null,
          incomeType: getTrimmedString(filters.incomeType) || null,
          policy: getTrimmedString(filters.policy) || null,
          payerId: Number(filters.payerId) > 0 ? Number(filters.payerId) : null,
          payerName: getTrimmedString(filters.payerName) || null,
          paged: true
      };
      // Pages of 1,000 groups: the whole list, not only the page on screen.
      const exportPageSize = 1000;
      const exportGroups = [];
      let exportTotal = 0;
      for (let exportPage = 0; exportPage === 0 || exportPage * exportPageSize < exportTotal; exportPage++) {
        const exportResponse = await exe('ExeChain', {
          chain: 'cmdFilterCashierTransfer',
          context: JSON.stringify({ ...exportContext, size: exportPageSize, page: exportPage })
        });
        if (!exportResponse || exportResponse.ok === false) {
          throw new Error(exportResponse && exportResponse.msg ? exportResponse.msg : t('Movements could not be loaded.'));
        }

        const exportPageResult = getPagedChainResult(exportResponse);
        exportTotal = exportPageResult.total;
        const exportSourceGroups = exportPageResult.rows
          .filter(group => !(filters.pending === true && getSupervisorMovementFirst(group).reversalDate));
        let exportPageGroups;
        try {
          exportPageGroups = await enrichSupervisorMovementsWithAccounting(exportSourceGroups);
        } catch (error) {
          exportPageGroups = markSupervisorMovementsUnaccounted(exportSourceGroups);
        }
        exportPageGroups.forEach(group => exportGroups.push(group));
        if (exportPageResult.rows.length === 0) break;
      }
      const exportPolicyCodes = await fetchSupervisorPolicyCodes(exportGroups).catch(() => ({}));
      const exportRows = exportGroups.map(group => {
        const item = getSupervisorMovementFirst(group);
        return {
          [t('ID')]: item.id || group.id || '',
          [t('Date')]: formatDate(group.date || item.date),
          [t('Status')]: item.reversalDate || item.reversalOfId || item.reversed
            ? t('Reverted')
            : t('Executed'),
          [t('Origin')]: getSupervisorMovementValues(group, 'sourceExternal').join(', '),
          [t('Destination')]: getSupervisorExportDestination(group),
          [t('Reference')]: getSupervisorMovementReferenceText(group),
          [t('Received')]: Number(item.amount || 0),
          [t('Amount')]: Number(group.amount || item.amount || 0),
          [t('Currency')]: getSupervisorMovementValues(group, 'currency').join(', '),
          [t('Payment method')]: getSupervisorPaymentMethodValues(group).join(', '),
          [t('Type')]: getSupervisorMovementNames(group, 'IncomeType', 'name').join(', ') || getSupervisorMovementValues(group, 'incomeType').join(', '),
          [t('Policy')]: getSupervisorPolicyIds(group).map(policyId => exportPolicyCodes[policyId] || getSupervisorPolicyCode(policyId)).join(', '),
          [t('Cashier ID')]: group.transferWorkspaceId || item.transferWorkspaceId || '',
          [t('User')]: getSupervisorMovementValues(group, 'user').join(', '),
          [t('Allocation')]: getSupervisorAllocationIds(group).join(', '),
          [t('Posted')]: group.accounted ? t('Yes') : t('No')
        };
      });

      const workbook = XLSX.utils.book_new();
      const worksheet = XLSX.utils.json_to_sheet(exportRows);
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Cash desk details');
      XLSX.writeFile(workbook, `cash-desk-details-${Date.now()}.xlsx`);
    } catch (error) {
      message.error(error && error.message ? error.message : String(error));
    } finally {
      setMovementExportLoading(false);
    }
  }

  function isCashReceiptReport(report) {
    const normalize = value => getTrimmedString(value)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '');
    const name = normalize(report && report.name);
    const reportCode = normalize(report && report.report);

    return (name.includes('recibo') && name.includes('caja'))
      || ['reciboglobal', 'reciboglobaloriginal', 'recibodecaja', 'roc', 'rociv'].includes(name)
      || ['reciboglobal', 'reciboglobaloriginal', 'recibodecaja', 'roc', 'rociv'].includes(reportCode);
  }

  function translateCashReceiptText(key, fallback) {
    const value = t(key);
    return value && value !== key ? value : fallback;
  }

  // ReciboGlobal and ROC_IV certify money received at the cash desk: they are issued only for the
  // main movement of a row, never for a payment detail or for a movement the system generates internally.
  function getCashReceiptBlockReason(movement) {
    if (!movement || movement.isExternal !== true) return 'detail';

    const source = getTrimmedString(movement.sourceExternal).toUpperCase();
    const internalType = getTrimmedString(movement.IncomeType && movement.IncomeType.internalType).toUpperCase();
    if (
      source.startsWith('ALLOCATION:')
      || /\sDEP$/.test(source)
      || internalType.startsWith('DEPOSIT-')
      || internalType === 'DEPOPAYMENT'
      || internalType === 'PPXA'
    ) {
      return 'internal';
    }

    return Number(movement.amount) > 0 ? '' : 'outflow';
  }

  function getCashReceiptBlockedMessage(transfer) {
    const messages = {
      detail: [
        'The cash receipt is only issued for the main movement. Movement {id} is a payment detail.',
        'El recibo de caja sólo se emite para el movimiento principal. El movimiento {id} es un detalle de pago.'
      ],
      internal: [
        'The cash receipt is only issued for the main movement. Movement {id} is an internal system movement.',
        'El recibo de caja sólo se emite para el movimiento principal. El movimiento {id} es un movimiento interno del sistema.'
      ],
      outflow: [
        'The cash receipt is only issued for the main movement. Movement {id} is not an income.',
        'El recibo de caja sólo se emite para el movimiento principal. El movimiento {id} no es un ingreso.'
      ]
    };
    const [key, fallback] = messages[transfer && transfer.blockReason] || messages.detail;
    return translateCashReceiptText(key, fallback).replace('{id}', String(transfer && transfer.transferId));
  }

  // The row of a payment is its main movement; its children are the payment details and never get a receipt.
  function getSelectedSupervisorReportTransfers() {
    const selectedGroups = movementSelectedRowKeys
      .map(key => movementRows.find(row => String(row && row.id) === String(key)))
      .filter(Boolean);
    const transfers = [];

    selectedGroups.forEach(group => {
      const transferId = Number(group && group.id);
      if (!Number.isFinite(transferId) || transferId <= 0) return;
      const allocationValue = Number(group.allocationId || group.Allocation && group.Allocation.id || 0);
      transfers.push({
        transferId: transferId,
        allocationId: Number.isFinite(allocationValue) && allocationValue > 0 ? allocationValue : 0,
        blockReason: getCashReceiptBlockReason(group)
      });
    });

    return Array.from(new Map(transfers.map(item => [item.transferId, item])).values());
  }

  function openSupervisorMovementReport(report) {
    const workspaceId = Number(selectedCashierRow && selectedCashierRow.id);
    const reportName = getTrimmedString(report && report.report);
    if (!workspaceId || !reportName) return;
    const ids = movementSelectedRowKeys.map(value => Number(value)).filter(value => Number.isFinite(value) && value > 0);

    if (!isCashReceiptReport(report)) {
      const transferId = ids.length ? `[${ids.join(',')}]` : '0';
      window.open(`#/reportview/${reportName}/workspaceId=${workspaceId}&transferId=${transferId}`, '_blank', 'noopener,noreferrer');
      return;
    }

    const selectedTransfers = getSelectedSupervisorReportTransfers();
    if (selectedTransfers.length === 0) return;

    const blockedTransfer = selectedTransfers.find(item => item.blockReason);
    if (blockedTransfer) {
      message.warning(getCashReceiptBlockedMessage(blockedTransfer));
      return;
    }

    const allocatedTransfers = selectedTransfers.filter(item => item.allocationId > 0);
    const unallocatedTransfers = selectedTransfers.filter(item => item.allocationId <= 0);

    if (allocatedTransfers.length > 0) {
      const transferId = allocatedTransfers[0].transferId;
      window.open(`#/reportview/${reportName}/workspaceId=${workspaceId}&transferId=${transferId}`, '_blank', 'noopener,noreferrer');
    }

    unallocatedTransfers.forEach(item => {
      window.open(`#/reportview/ROC_IV/workspaceId=${workspaceId}&transferId=${item.transferId}`, '_blank', 'noopener,noreferrer');
    });
  }

  function openSupervisorCustomerStatement() {
    setCustomerStatementDateMode('cutoff');
    setCustomerStatementVisible(true);
    customerStatementForm.setFieldsValue({
      holderId: undefined,
      policyId: undefined,
      FechaCorte: getDatePickerValue(new Date()),
      FechaDesde: undefined,
      FechaHasta: undefined
    });
  }

  function generateSupervisorCustomerStatement(values) {
    const holderId = Number(values && values.holderId);
    const policyId = Number(values && values.policyId);
    const formatReportDate = value => values && value && typeof value.format === 'function'
      ? value.format('YYYY-MM-DD')
      : '';
    const fechaCorte = formatReportDate(values && values.FechaCorte);
    const fechaDesde = formatReportDate(values && values.FechaDesde);
    const fechaHasta = formatReportDate(values && values.FechaHasta);

    if ((!Number.isInteger(holderId) || holderId <= 0)
      && (!Number.isInteger(policyId) || policyId <= 0)) {
      message.error(t('Select a contact or a policy.'));
      return;
    }

    if (customerStatementDateMode === 'cutoff' && !fechaCorte) {
      message.error(t('Please select a cutoff date.'));
      return;
    }

    if (customerStatementDateMode === 'range' && (!fechaDesde || !fechaHasta)) {
      message.error(t('Please select both range dates.'));
      return;
    }

    const params = [
      `holderId=${Number.isInteger(holderId) && holderId > 0 ? holderId : ''}`,
      `policyId=${Number.isInteger(policyId) && policyId > 0 ? policyId : ''}`,
      `FechaCorte=${customerStatementDateMode === 'cutoff' ? encodeURIComponent(fechaCorte) : encodeURIComponent('(none)')}`,
      `FechaDesde=${customerStatementDateMode === 'range' ? encodeURIComponent(fechaDesde) : encodeURIComponent('(none)')}`,
      `FechaHasta=${customerStatementDateMode === 'range' ? encodeURIComponent(fechaHasta) : encodeURIComponent('(none)')}`
    ];

    const url = `${window.location.origin}/#/reportview/EstadoCuentaCliente/${params.join('&')}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setCustomerStatementVisible(false);
  }

  async function openAccountingMovements() {
    const selectedKey = movementSelectedRowKeys[0];
    const selectedGroup = movementRows.find(row => String(row && row.id) === String(selectedKey));
    if (!selectedGroup) {
      message.warning(t('Select a movement first.'));
      return;
    }

    const references = getSupervisorAccountingReferences(selectedGroup);
    setAccountingMovementTitle(getSupervisorMovementReferenceText(selectedGroup));
    setAccountingMovementsRows([]);
    setAccountingMovementsVisible(true);
    setAccountingMovementsLoading(true);

    try {
      if (references.length === 0) {
        return;
      }

      const filters = references.reduce((parts, reference) => {
        const current = parts.find(item => item.entity === reference.entity);
        if (current) current.ids.push(reference.entityId);
        else parts.push({ entity: reference.entity, ids: [reference.entityId] });
        return parts;
      }, []).map(item => `[entity] = '${item.entity}' AND [entityId] IN (${item.ids.join(',')})`);

      const response = await exe('RepoTransaction', {
        operation: 'GET',
        filter: filters.length > 1 ? `(${filters.join(' OR ')})` : filters[0],
        include: ['Lines', 'Lines.Account'],
        size: 0,
        page: 0,
        entity: null,
        bulkJson: null
      });

      if (!response || response.ok === false) {
        throw new Error(response && response.msg ? response.msg : t('Accounting entries could not be loaded.'));
      }

      setAccountingMovementsRows(getRows(response));
    } catch (error) {
      setAccountingMovementsRows([]);
      message.error(error && error.message ? error.message : String(error));
    } finally {
      setAccountingMovementsLoading(false);
    }
  }

  function getMonthRange(dateLike) {
    const base = dateLike ? new Date(dateLike) : new Date();
    const start = new Date(base.getFullYear(), base.getMonth(), 1);
    const end = new Date(base.getFullYear(), base.getMonth() + 1, 0);
    return { start, end };
  }

  function formatDateForFilter(dateLike) {
    const date = dateLike && typeof dateLike.toDate === 'function'
      ? dateLike.toDate()
      : new Date(dateLike);

    if (Number.isNaN(date.getTime())) {
      return '';
    }

    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function getDatePickerValue(dateLike) {
    if (typeof moment !== 'undefined') {
      return moment(dateLike);
    }

    return new Date(dateLike);
  }

  function getRows(response) {
    const data = response && response.outData;
    if (Array.isArray(data)) {
      return data;
    }
    if (data) {
      return [data];
    }
    return [];
  }

  function getAccountingTransactionLines(transaction) {
    if (!transaction) return [];
    if (Array.isArray(transaction.Lines)) return transaction.Lines;
    if (Array.isArray(transaction.lines)) return transaction.lines;
    return [];
  }

  function getAccountingAccountName(line) {
    const account = line && (line.Account || line.accountData || line.accountInfo);
    return account && (account.name || account.description || account.code) || '-';
  }

  function getAccountingLineNumber(line) {
    if (!line) return '-';
    return line.order !== undefined && line.order !== null ? line.order : '-';
  }

  function getAccountingTransactionTotal(transaction, field) {
    const transactions = transaction ? [transaction] : [];
    return (Array.isArray(transactions) ? transactions : []).reduce((total, transaction) => (
      total + getAccountingTransactionLines(transaction).reduce((lineTotal, line) => (
        lineTotal + Number(line && line[field] || 0)
      ), 0)
    ), 0);
  }

  function renderAccountingText(value) {
    const text = value === undefined || value === null || String(value).trim() === '' ? '-' : String(value);
    if (text === '-') return text;

    return (
      <Tooltip title={text}>
        <span className="cashier-supervisor-accounting-text">{text}</span>
      </Tooltip>
    );
  }

  function getTrimmedString(value) {
    return String(value === undefined || value === null ? '' : value).trim();
  }

  function escapeSqlString(value) {
    return getTrimmedString(value).replace(/'/g, "''");
  }

  function getBranchLabel(record) {
    if (!record) return '-';
    const branch = record.Branch || {};
    return getTrimmedString(branch.name || branch.code || record.branchCode || '-');
  }

  function getCashierLabel(record) {
    if (!record) return '-';
    return getTrimmedString(record.user || '-');
  }

  function loadBranches() {
    exe('RepoBranch', { operation: 'GET' })
      .then(response => {
        if (!response || response.ok === false) {
          throw new Error(response && response.msg ? response.msg : t('Branches could not be loaded.'));
        }

        const rows = getRows(response);
        const options = rows.map(item => {
          const code = getTrimmedString(item && (item.code || item.id || item.branchCode));
          const name = getTrimmedString(item && (item.name || item.description || item.xdescripcion_l || code));
          return {
            value: code,
            label: name || code
          };
        }).filter(item => item.value);

        setBranches(options);
      })
      .catch(error => {
        setBranches([]);
        message.error(error && error.message ? error.message : String(error));
      });
  }

  function applyCurrentMonthDefaults() {
    const range = getMonthRange(new Date());
    form.setFieldsValue({
      dateFrom: getDatePickerValue(range.start),
      dateTo: getDatePickerValue(range.end)
    });
    loadTransferWorkspaces({
      pagination: transferPagination,
      values: {
        dateFrom: range.start,
        dateTo: range.end
      }
    });
  }

  function searchCashiers(value) {
    const text = getTrimmedString(value);

    if (cashierSearchTimeoutRef.current) {
      clearTimeout(cashierSearchTimeoutRef.current);
    }

    if (text.length < 3) {
      setCashiers([]);
      setCashierLoading(false);
      return;
    }

    cashierSearchTimeoutRef.current = setTimeout(() => {
      setCashierLoading(true);
      exe('GetUsers', {
        filter: `email like '${escapeSqlString(text)}%'`
      })
        .then(response => {
          if (!response || response.ok === false) {
            throw new Error(response && response.msg ? response.msg : t('Cashiers could not be loaded.'));
          }

          const rows = getRows(response);
          const options = rows.map(item => {
            const email = getTrimmedString(item && (item.email || item.usrEmail || item.userEmail));
            const name = getTrimmedString(item && (item.name || item.fullName || item.userName || item.username || email));
            return {
              value: email,
              label: name && name !== email ? `${name} (${email})` : email
            };
          }).filter(item => item.value);

          setCashiers(options);
        })
        .catch(error => {
          setCashiers([]);
          message.error(error && error.message ? error.message : String(error));
        })
        .finally(() => {
          setCashierLoading(false);
        });
    }, 350);
  }

  function normalizeRows(response) {
    const data = response && response.outData;
    if (Array.isArray(data)) {
      return data;
    }
    if (data) {
      return [data];
    }
    return [];
  }

  // cmdFilterCashierTransfer with paged: true answers { rows, total }.
  function getPagedChainResult(response) {
    const data = response && response.outData;
    if (data && !Array.isArray(data) && Array.isArray(data.rows)) {
      return { rows: data.rows, total: Number(data.total) || 0 };
    }

    const rows = getRows(response);
    return { rows, total: getResponseTotal(response, rows) };
  }

  function getResponseTotal(response, rows) {
    const directTotal = Number(response && response.total);
    if (Number.isFinite(directTotal) && directTotal >= 0) {
      return directTotal;
    }

    const nestedTotal = Number(response && response.outData && response.outData.total);
    if (Number.isFinite(nestedTotal) && nestedTotal >= 0) {
      return nestedTotal;
    }

    return Array.isArray(rows) ? rows.length : 0;
  }

  function buildTransferWorkspaceFilter(values) {
    const filters = [];
    const branchCode = getTrimmedString(values && values.branch);
    const cashier = getTrimmedString(values && values.cashier);
    const cashDeskId = Number(values && values.cashDeskId);
    const status = getTrimmedString(values && values.status);
    const dateFrom = values && values.dateFrom;
    const dateTo = values && values.dateTo;

    if (branchCode) {
      filters.push(`branchCode='${escapeSqlString(branchCode)}'`);
    }

    if (cashier) {
      filters.push(`[user]='${escapeSqlString(cashier)}'`);
    }

    if (Number.isFinite(cashDeskId) && cashDeskId > 0) {
      filters.push(`id=${cashDeskId}`);
    }

    if (status === '0' || status === '1') {
      filters.push(`closed=${Number(status)}`);
    }

    const fromText = formatDateForFilter(dateFrom);
    const toText = formatDateForFilter(dateTo);
    if (fromText && toText) {
      filters.push(`[date] >= '${fromText}' AND [date] <= '${toText}'`);
    } else if (fromText) {
      filters.push(`[date] >= '${fromText}'`);
    } else if (toText) {
      filters.push(`[date] <= '${toText}'`);
    }

    return filters.join(' AND ');
  }

  function loadTransferWorkspaces(params = {}) {
    const values = params.values || form.getFieldsValue();
    const pagination = params.pagination || transferPagination;
    const filter = buildTransferWorkspaceFilter(values);
    const pageSize = Number(pagination && pagination.pageSize) || 25;
    const currentPage = Number(pagination && pagination.current) || 1;
    const backendPage = Math.max(currentPage - 1, 0);

    setTransferLoading(true);

    exe('RepoTransferWorkspace', {
      operation: 'GET',
      include: ['Branch'],
      filter: filter || null,
      size: pageSize,
      page: backendPage
    })
      .then(response => {
        if (!response || response.ok === false) {
          throw new Error(response && response.msg ? response.msg : t('Cash desks could not be loaded.'));
        }

        const rows = normalizeRows(response);
        const total = getResponseTotal(response, rows);
        setTransferRows(rows);
        setTransferTotal(total);
        setTransferPagination({
          current: currentPage,
          pageSize: pageSize
        });

        // The supervisor view starts without a selected cash desk.
        // Selection is made explicitly by clicking a row.
        setSelectedCashierRow(null);
      })
      .catch(error => {
        setTransferRows([]);
        setSelectedCashierRow(null);
        message.error(error && error.message ? error.message : String(error));
      })
      .finally(() => {
        setTransferLoading(false);
      });
  }

  function handleSearchTransfers() {
    setSearchVisible(false);
    loadTransferWorkspaces({
      pagination: { current: 1, pageSize: transferPagination.pageSize },
      values: form.getFieldsValue()
    });
  }

  function handleClearTransfers() {
    form.resetFields();
    applyCurrentMonthDefaults();
    setSearchVisible(false);
  }

  function handleOpenCashDeskAudit() {
    if (!selectedCashierRow || !selectedCashierRow.id) {
      message.warning(t('Please select a cash desk first'));
      return;
    }

    const workspaceId = selectedCashierRow.id;
    const url = `${window.location.origin}/#/reportview/rptArqueoDeCajaDetallado/workspaceId=${workspaceId}&transferId=0`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function handleOpenCashDeskDetailedBreakdown() {
    if (!selectedCashierRow || !selectedCashierRow.id) {
      message.warning(t('Please select a cash desk first'));
      return;
    }

    const workspaceId = selectedCashierRow.id;
    const url = `${window.location.origin}/#/reportview/ReporteDeIngresosCaja/workspaceId=${workspaceId}&transferId=0`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function handleOpenDetailedCashDeskAuditReport() {
    if (!selectedCashierRow || !selectedCashierRow.id) {
      message.warning(t('Please select a cash desk first'));
      return;
    }

    const workspaceId = selectedCashierRow.id;
    const url = `${window.location.origin}/#/reportview/${encodeURIComponent('Arqueo de Caja Detallado')}/TransferWorkSpaceId=${workspaceId}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function handleOpenBankDepositSummary() {
    if (!selectedCashierRow || !selectedCashierRow.id) {
      message.warning(t('Please select a cash desk first'));
      return;
    }

    const workspaceId = selectedCashierRow.id;
    const url = `${window.location.origin}/#/reportview/DepositoBancoCaja/workspaceId=${workspaceId}&transferId=0`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function handleOpenReceiptDetailReport() {
    if (!selectedCashierRow || !selectedCashierRow.id) {
      message.warning(t('Please select a cash desk first'));
      return;
    }

    const workspaceId = selectedCashierRow.id;
    const url = `${window.location.origin}/#/reportview/DetalleRecibosCaja/workspaceId=${workspaceId}&transferId=0`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function handleOpenCashDeskAccountingSummaryReport() {
    if (!selectedCashierRow || !selectedCashierRow.id) {
      message.warning(t('Please select a cash desk first'));
      return;
    }

    const workspaceId = selectedCashierRow.id;
    const url = `${window.location.origin}/#/reportview/ResumenMayorizacionCajaDetalle/workspaceId=${workspaceId}&transferId=0`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function handleOpenCashDeskAccountingSummaryReportCompact() {
    if (!selectedCashierRow || !selectedCashierRow.id) {
      message.warning(t('Please select a cash desk first'));
      return;
    }

    const workspaceId = selectedCashierRow.id;
    const url = `${window.location.origin}/#/reportview/ResumenMayorizacionCajaResumen/workspaceId=${workspaceId}&transferId=0`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function handleTableChange(pagination) {
    loadTransferWorkspaces({
      pagination: {
        current: pagination.current,
        pageSize: pagination.pageSize
      },
      values: form.getFieldsValue()
    });
  }

  const cashierColumns = [
    { title: t('Cash desk id'), dataIndex: 'id', key: 'id', width: 110, align: 'center' },
    {
      title: t('Branch'),
      dataIndex: 'branchCode',
      key: 'branchCode',
      width: 180,
      render: (_, record) => getBranchLabel(record)
    },
    {
      title: t('Cashier'),
      dataIndex: 'user',
      key: 'user',
      width: 280,
      render: (_, record) => getCashierLabel(record)
    },
    {
      title: t('Cash date'),
      dataIndex: 'date',
      key: 'date',
      width: 170,
      align: 'center',
      render: value => formatDate(value)
    },
    {
      title: t('Status'),
      dataIndex: 'status',
      key: 'status',
      width: 110,
      align: 'center',
      render: (_, record) => {
        const status = record && record.closed ? 'Closed' : 'Open';
        return (
          <Tag className={status === 'Open' ? 'cashier-supervisor-status-open' : 'cashier-supervisor-status-closed'}>
            {t(status)}
          </Tag>
        );
      }
    }
  ];

  const supervisorMovementColumns = [
    {
      title: t('ID'),
      key: 'id',
      width: 70,
      align: 'center',
      render: (_, group) => group.id || getSupervisorMovementFirst(group).id || '-'
    },
    { title: t('Date'), dataIndex: 'date', key: 'date', width: 63, align: 'center', render: formatDate },
    { title: t('Status'), key: 'status', width: 70, align: 'center', render: (_, group) => renderSupervisorMovementStatus(group) },
    { title: t('Origin'), key: 'origin', width: 90, align: 'center', render: (_, group) => renderSupervisorMovementValues(group, 'sourceExternal') },
    { title: t('Destination'), key: 'destination', width: 170, render: (_, group) => renderSupervisorMovementDestination(group) },
    { title: t('Reference'), key: 'reference', width: 90, render: (_, group) => renderSupervisorMovementReference(group) },
    { title: t('Amount'), key: 'amountCurrency', width: 70, align: 'right', render: (_, group) => renderSupervisorAmountWithCurrency(group) },
    { title: t('Payment method'), key: 'paymentMethod', width: 100, render: (_, group) => renderSupervisorMovementPaymentMethods(group) },
    { title: t('Type'), key: 'type', width: 100, render: (_, group) => renderSupervisorMovementIncomeTypes(group) },
    { title: t('Policy'), key: 'policy', width: 110, align: 'center', render: (_, group) => renderSupervisorPolicies(group) },
    { title: t('User'), key: 'user', width: 100, render: (_, group) => renderSupervisorMovementUser(group) },
    { title: t('Allocation'), key: 'allocation', width: 90, align: 'center', render: (_, group) => renderSupervisorAllocations(group) },
    { title: t('Posted'), key: 'accounted', width: 105, align: 'center', render: (_, group) => (
      <Tag color={group.accounted ? 'success' : 'error'}>{group.accounted ? t('Yes') : t('No')}</Tag>
    ) }
  ];

  const accountingColumnKeys = new Set(['accounted']);
  const supervisorMovementDetailColumns = supervisorMovementColumns.filter(column => !accountingColumnKeys.has(column.key));
  const supervisorQuickSearchColumns = supervisorMovementDetailColumns.map(column => column.key === 'type'
    ? {
      ...column,
      width: 120,
      render: (_, group) => renderSupervisorQuickSearchType(group)
    }
    : column);
  const supervisorPaidPremiumColumns = supervisorMovementDetailColumns;
  const supervisorCashDeskDetailColumns = supervisorMovementDetailColumns
    .filter(column => column.key !== 'paymentMethod' && column.key !== 'type' && column.key !== 'policy')
    .map(column => column.key === 'destination'
      ? { ...column, render: (_, item) => renderSupervisorCashDeskDetailDestination(item) }
      : column)
    .reduce((columns, column) => {
      columns.push(column);
      if (column.key === 'id') {
        columns.push(
          {
            title: t('Life policy ID'),
            key: 'detailLifePolicyId',
            width: 90,
            align: 'center',
            render: (_, item) => renderPolicyIdLink(item && item.detailLifePolicyId)
          },
          {
            title: t('Pay plan ID'),
            key: 'detailPayPlanId',
            width: 90,
            align: 'center',
            render: (_, item) => renderPayPlanDetailLink(item)
          }
        );
      }
      return columns;
    }, []);
  const supervisorTransitPremiumColumns = [
    {
      title: t('ID'),
      key: 'id',
      width: 50,
      align: 'center',
      render: (_, group) => getSupervisorMovementFirst(group).id || group.id || '-'
    },
    { title: t('Date'), dataIndex: 'date', key: 'date', width: 60, align: 'center', render: formatDate },
    { title: t('Status'), key: 'status', width: 60, align: 'center', render: (_, group) => renderSupervisorMovementStatus(group) },
    { title: t('Origin'), key: 'origin', width: 80, align: 'left', render: (_, group) => renderSupervisorMovementValues(group, 'sourceExternal') },
    { title: t('Destination'), key: 'destination', width: 170, render: (_, group) => renderSupervisorMovementDestination(group) },
    { title: t('Reference'), key: 'reference', width: 90, render: (_, group) => renderSupervisorTransitPremiumReference(group) },
    { title: t('Amount'), key: 'amountCurrency', width: 70, align: 'right', render: (_, group) => renderSupervisorAmountWithCurrency(group) },
    { title: t('Payment method'), key: 'paymentMethod', width: 100, render: (_, group) => renderSupervisorMovementPaymentMethods(group) },
    { title: t('Type'), key: 'type', width: 100, render: (_, group) => renderSupervisorMovementIncomeTypes(group) },
    { title: t('User'), key: 'user', width: 100, render: (_, group) => renderSupervisorMovementUser(group) }
  ];

  const accountingLineColumns = [
    { title: t('Line'), key: 'line', width: '8%', align: 'center', render: (_, line) => renderAccountingText(getAccountingLineNumber(line)) },
    { title: t('Account'), dataIndex: 'account', key: 'account', width: '16%', render: renderAccountingText },
    { title: t('Account name'), key: 'accountName', width: '24%', render: (_, line) => renderAccountingText(getAccountingAccountName(line)) },
    { title: t('Comments'), dataIndex: 'comments', key: 'comments', width: '30%', render: renderAccountingText },
    { title: t('Debit'), dataIndex: 'debit', key: 'debit', width: '11%', align: 'right', render: renderGridMoney },
    { title: t('Credit'), dataIndex: 'credit', key: 'credit', width: '11%', align: 'right', render: renderGridMoney }
  ];

  const accountingMovementColumns = [
    { title: t('Transaction ID'), dataIndex: 'id', key: 'id', width: 100, align: 'center' },
    { title: t('Creation date'), dataIndex: 'date', key: 'date', width: 145, render: formatDateTime },
    { title: t('Accounting date'), dataIndex: 'effectiveDate', key: 'effectiveDate', width: 145, render: formatDateSlash },
    { title: t('Description'), dataIndex: 'description', key: 'description', width: 300, render: renderAccountingText },
    { title: t('Debit'), key: 'debit', width: 100, align: 'right', render: (_, transaction) => renderGridMoney(getAccountingTransactionTotal(transaction, 'debit')) },
    { title: t('Credit'), key: 'credit', width: 100, align: 'right', render: (_, transaction) => renderGridMoney(getAccountingTransactionTotal(transaction, 'credit')) }
  ];

  const premiumColumns = [
    { title: t('Payment'), dataIndex: 'payment', key: 'payment', width: 130 },
    { title: t('Policy'), dataIndex: 'policy', key: 'policy', width: 130 },
    { title: t('Installment'), dataIndex: 'installment', key: 'installment', width: 110, align: 'center' },
    { title: t('Premium'), dataIndex: 'premium', key: 'premium', width: 110, align: 'right', render: renderGridMoney },
    { title: t('Expenses'), dataIndex: 'expenses', key: 'expenses', width: 110, align: 'right', render: renderGridMoney },
    { title: t('Tax'), dataIndex: 'tax', key: 'tax', width: 110, align: 'right', render: renderGridMoney },
    { title: t('Interest'), dataIndex: 'interest', key: 'interest', width: 110, align: 'right', render: renderGridMoney },
    { title: t('Total'), dataIndex: 'total', key: 'total', width: 120, align: 'right', render: renderGridMoney }
  ];

  function applySupervisorMovementFilters(values) {
    const rawMinAmount = values && values.minAmount;
    const rawMaxAmount = values && values.maxAmount;
    const hasMinAmount = rawMinAmount !== undefined && rawMinAmount !== null && rawMinAmount !== '';
    const hasMaxAmount = rawMaxAmount !== undefined && rawMaxAmount !== null && rawMaxAmount !== '';
    const minAmount = Number(rawMinAmount);
    const maxAmount = Number(rawMaxAmount);

    if (hasMinAmount !== hasMaxAmount) {
      message.warning(t('Select both the minimum and maximum amount.'));
      return;
    }
    if (hasMinAmount && (!Number.isFinite(minAmount) || !Number.isFinite(maxAmount))) {
      message.warning(t('The minimum and maximum amounts must be valid numbers.'));
      return;
    }
    if (hasMinAmount && minAmount > maxAmount) {
      message.warning(t('The minimum amount cannot be greater than the maximum amount.'));
      return;
    }

    const filters = {
      pending: values && values.pending === true,
      transferId: values && values.transferId,
      minAmount: hasMinAmount ? minAmount : null,
      maxAmount: hasMaxAmount ? maxAmount : null,
      incomeType: values && values.incomeType,
      policy: getTrimmedString(values && values.policy) || null,
      payerId: Number(values && values.payerId) > 0 ? Number(values.payerId) : null,
      payerName: getTrimmedString((movementPayerOptions.find(item => String(item.value) === String(values && values.payerId)) || {}).name) || null
    };
    setMovementFilters(filters);
    setMovementFilterVisible(false);
    loadSupervisorMovements({
      filters,
      pagination: { current: 1, pageSize: movementPagination.pageSize }
    });
  }

  function clearSupervisorMovementFilters() {
    movementFilterForm.resetFields();
    if (movementPayerSearchTimeoutRef.current) {
      clearTimeout(movementPayerSearchTimeoutRef.current);
      movementPayerSearchTimeoutRef.current = null;
    }
    setMovementPayerOptions([]);
    applySupervisorMovementFilters({});
  }

  function applySupervisorQuickSearchFilters(values) {
    const payer = quickSearchPayerOptions.find(item => String(item.value) === String(values && values.payer));
    const transferId = values && values.transferId;
    const incomeType = getTrimmedString(values && values.incomeType);
    const minAmount = values && values.minAmount;
    const maxAmount = values && values.maxAmount;
    const dateFrom = values && values.dateFrom;
    const dateTo = values && values.dateTo;
    const hasTransferId = Number.isInteger(Number(transferId)) && Number(transferId) > 0;
    const hasAmountFrom = minAmount !== undefined && minAmount !== null && minAmount !== '';
    const hasAmountTo = maxAmount !== undefined && maxAmount !== null && maxAmount !== '';
    const hasDateFrom = dateFrom !== undefined && dateFrom !== null;
    const hasDateTo = dateTo !== undefined && dateTo !== null;
    const hasPayer = payer && Number(payer.id) > 0;

    if (!hasTransferId && !incomeType && !hasAmountFrom && !hasAmountTo && !hasDateFrom && !hasDateTo && !hasPayer) {
      message.warning(t('Enter at least one filter before searching.'));
      return;
    }

    if (hasAmountFrom !== hasAmountTo) {
      message.warning(t('Select both the minimum and maximum amount.'));
      return;
    }

    if (hasAmountFrom && (!Number.isFinite(Number(minAmount)) || !Number.isFinite(Number(maxAmount)))) {
      message.warning(t('The minimum and maximum amounts must be valid numbers.'));
      return;
    }

    if (hasAmountFrom && Number(minAmount) > Number(maxAmount)) {
      message.warning(t('The minimum amount cannot be greater than the maximum amount.'));
      return;
    }

    if (hasDateFrom !== hasDateTo) {
      message.warning(t('Select both the start and end date.'));
      return;
    }

    if (hasDateFrom && hasDateTo) {
      const startTime = typeof dateFrom.valueOf === 'function' ? dateFrom.valueOf() : new Date(dateFrom).getTime();
      const endTime = typeof dateTo.valueOf === 'function' ? dateTo.valueOf() : new Date(dateTo).getTime();
      if (Number.isFinite(startTime) && Number.isFinite(endTime) && startTime > endTime) {
        message.warning(t('The start date cannot be later than the end date.'));
        return;
      }
    }

    const filters = {
      transferId,
      incomeType: values && values.incomeType,
      minAmount,
      maxAmount,
      payerId: payer && payer.id,
      payerName: payer && payer.name,
      dateFrom,
      dateTo
    };
    setQuickSearchFilters(filters);
    setQuickSearchFilterVisible(false);
    loadSupervisorQuickSearch({
      filters,
      pagination: { current: 1, pageSize: quickSearchPagination.pageSize }
    });
  }

  function clearSupervisorQuickSearchFilters() {
    quickSearchFilterForm.resetFields();
    setQuickSearchPayerOptions([]);
    setQuickSearchFilters({});
    setQuickSearchRows([]);
    setQuickSearchTotal(0);
    setQuickSearchSelectedRowKey(null);
    setQuickSearchPagination({ current: 1, pageSize: quickSearchPagination.pageSize });
    setQuickSearchFilterVisible(false);
  }

  const supervisorMovementContent = (
    <>
    <Spin spinning={movementExportLoading} tip={t('Exporting...')}>
    <Card size="small">
      <div className="cashier-supervisor-toolbar cashier-supervisor-spaced-toolbar">
        <Space wrap>
        <Button
          type="primary"
          className="cashier-supervisor-detail-filter-button"
          onClick={() => setMovementFilterVisible(true)}
          disabled={!selectedCashierRow}
        >
          <SearchIcon />
          {t('Filter')}
        </Button>
        <Dropdown
          trigger={['click']}
          placement="bottomLeft"
          menu={{
            items: movementReports.map((report, index) => ({
              key: `${report.report}-${index}`,
              label: t(report.name),
              onClick: () => openSupervisorMovementReport(report)
            }))
          }}
        >
          <Button className="cashier-supervisor-reports-button" disabled={!selectedCashierRow || movementReports.length === 0}>
            <ReportIcon /> {t('Reports')}
          </Button>
        </Dropdown>
        <Button
          className="cashier-supervisor-accounting-button"
          onClick={openAccountingMovements}
          loading={accountingMovementsLoading}
          disabled={!selectedCashierRow || movementSelectedRowKeys.length === 0}
        >
          <ReportIcon /> {t('Accounting movements')}
        </Button>
        <Button
          className="cashier-supervisor-outline-button"
          onClick={() => loadSupervisorMovements({ pagination: { current: 1, pageSize: movementPagination.pageSize } })}
          loading={movementLoading}
          disabled={!selectedCashierRow}
        >
          <RefreshIcon />
          {t('Refresh')}
        </Button>
        <Button
          type="primary"
          className="cashier-supervisor-export-button"
          onClick={exportSupervisorMovements}
          loading={movementExportLoading}
          disabled={!selectedCashierRow || movementRows.length === 0}
        >
          <ExportIcon /> {t('Export')}
        </Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        columns={supervisorMovementColumns}
        dataSource={movementRows}
        size="small"
        bordered
        className="cashier-supervisor-table cashier-supervisor-cash-desk-detail-table"
        loading={movementLoading}
        pagination={{
          current: movementPagination.current,
          pageSize: movementPagination.pageSize,
          total: movementTotal,
          showSizeChanger: true,
          pageSizeOptions: ['15', '25', '50', '100']
        }}
        rowClassName={record => movementSelectedRowKeys.some(key => String(key) === String(record && record.id))
          ? 'cashier-supervisor-selected-row'
          : ''}
        onChange={pagination => loadSupervisorMovements({
          filters: movementFilters,
          pagination: { current: pagination.current, pageSize: pagination.pageSize }
        })}
        onRow={record => ({
          onClick: event => {
            if (event.target.closest('button, a, input, .ant-checkbox-wrapper, .ant-radio-wrapper')) return;
            const key = record && record.id;
            if (key !== undefined && key !== null) {
              setMovementSelectedRowKeys([key]);
            }
          }
        })}
        scroll={{ x: 2200, y: transferScrollY }}
        expandable={{
          rowExpandable: record => getSupervisorMovementChildren(record).length > 0,
          expandedRowRender: record => (
            <Table
              rowKey={(item, index) => `${item && item.id || 'movement'}-${index}`}
              columns={supervisorCashDeskDetailColumns}
              dataSource={getSupervisorCashDeskDetailRows(record)}
              size="small"
              pagination={false}
              bordered
              tableLayout="fixed"
              className="cashier-supervisor-installment-menu-table cashier-supervisor-cash-desk-detail-lines-table"
              style={{ width: '100%' }}
            />
          )
        }}
      />
    </Card>
    </Spin>
    <Modal
      title={`${t('Accounting movements')}${accountingMovementTitle && accountingMovementTitle !== '-' ? ` - ${accountingMovementTitle}` : ''}`}
      open={accountingMovementsVisible}
      onCancel={() => setAccountingMovementsVisible(false)}
      footer={null}
      width={1100}
      bodyStyle={{ height: 520, maxHeight: 'calc(100vh - 180px)', overflowY: 'auto', overflowX: 'hidden' }}
      destroyOnClose
    >
      <Table
        rowKey="id"
        columns={accountingMovementColumns}
        dataSource={accountingMovementsRows}
        size="small"
        bordered
        className="cashier-supervisor-table cashier-supervisor-accounting-table cashier-supervisor-accounting-master-table"
        loading={accountingMovementsLoading}
        pagination={false}
        tableLayout="fixed"
        locale={{ emptyText: t('No accounting entries found.') }}
        expandable={{
          expandedRowRender: transaction => (
            <Table
              rowKey={(line, index) => `${transaction && transaction.id || 'transaction'}-${line && line.id || index}`}
              columns={accountingLineColumns}
              dataSource={getAccountingTransactionLines(transaction)}
              size="small"
              bordered
              pagination={false}
              tableLayout="fixed"
              className="cashier-supervisor-installment-menu-table cashier-supervisor-accounting-table cashier-supervisor-accounting-lines-table"
              style={{ width: '100%' }}
              locale={{ emptyText: t('No accounting lines found.') }}
            />
          )
        }}
      />
    </Modal>
    </>
  );

  const supervisorQuickSearchContent = (
    <Spin spinning={quickSearchLoading || quickSearchExportLoading} tip={quickSearchExportLoading ? t('Exporting...') : undefined}>
      <Card size="small">
        <div className="cashier-supervisor-toolbar cashier-supervisor-spaced-toolbar">
          <Space wrap>
            <Button
              type="primary"
              className="cashier-supervisor-detail-filter-button"
              onClick={() => setQuickSearchFilterVisible(true)}
            >
              <SearchIcon />
              {t('Filter')}
            </Button>
            <Button
              type="primary"
              className="cashier-supervisor-export-button"
              onClick={exportSupervisorQuickSearch}
              loading={quickSearchExportLoading}
              disabled={quickSearchRows.length === 0}
            >
              <ExportIcon />
              {t('Export')}
            </Button>
            <Button
              className="cashier-supervisor-accounting-button"
              onClick={goToSupervisorQuickSearchMovement}
              disabled={!quickSearchSelectedRowKey}
              loading={quickSearchMovementNavigationLoading}
            >
              <ReportIcon />
              {t('Go to movement')}
            </Button>
          </Space>
        </div>
        <Table
          rowKey="id"
          columns={supervisorQuickSearchColumns}
          dataSource={quickSearchRows}
          size="small"
          bordered
          className="cashier-supervisor-table cashier-supervisor-cash-desk-detail-table"
          loading={quickSearchLoading}
          rowSelection={{
            type: 'radio',
            selectedRowKeys: quickSearchSelectedRowKey ? [quickSearchSelectedRowKey] : [],
            onChange: keys => setQuickSearchSelectedRowKey(keys.length ? keys[0] : null)
          }}
          pagination={{
            current: quickSearchPagination.current,
            pageSize: quickSearchPagination.pageSize,
            total: quickSearchTotal,
            showSizeChanger: true,
            pageSizeOptions: ['15', '25', '50', '100']
          }}
          onChange={pagination => loadSupervisorQuickSearch({
            filters: quickSearchFilters,
            pagination: { current: pagination.current, pageSize: pagination.pageSize }
          })}
          rowClassName={record => String(record && record.id) === String(quickSearchSelectedRowKey)
            ? 'cashier-supervisor-selected-row'
            : ''}
          onRow={record => ({
            onClick: event => {
              if (event.target.closest('button, a, input, .ant-checkbox-wrapper, .ant-radio-wrapper')) return;
              setQuickSearchSelectedRowKey(record && record.id !== undefined ? record.id : null);
            }
          })}
          scroll={{ x: 1540, y: transferScrollY }}
          locale={{ emptyText: t('Use the filter to search movements.') }}
        />
      </Card>
    </Spin>
  );

  function renderStatusBar() {
    const row = selectedCashierRow || {};
    const status = selectedCashierRow ? (selectedCashierRow.closed ? 'Closed' : 'Open') : '-';

    return (
      <div className="cashier-supervisor-status-bar">
        <span className="cashier-supervisor-status-item">
          <strong>{t('Selected cash desk id')}:</strong>
          <span>{row.id || '-'}</span>
        </span>
        <span className="cashier-supervisor-status-item">
          <strong>{t('Cash desk date')}:</strong>
          <span>{row.date ? formatDate(row.date) : '-'}</span>
        </span>
        <span className="cashier-supervisor-status-item">
          <strong>{t('Cashier User')}:</strong>
          <span>{row.user ? getCashierLabel(row) : '-'}</span>
        </span>
        <span className="cashier-supervisor-status-item">
          <strong>{t('Cash desk status')}:</strong>
          {status === '-' ? (
            <span>-</span>
          ) : (
            <Tag className={status === 'Open' ? 'cashier-supervisor-status-open' : 'cashier-supervisor-status-closed'}>
              {t(status)}
            </Tag>
          )}
        </span>
      </div>
    );
  }

  const cashDeskTabContent = (
    <Card size="small">
      <div className="cashier-supervisor-toolbar">
        <Space wrap>
          <Button type="primary" onClick={() => setSearchVisible(true)}>
            <SearchIcon /> {t('Search')}
          </Button>
          <Dropdown
            menu={{
              items: [
                {
                  key: 'cash-desk-audit',
                  label: t('Detailed cash desk audit'),
                  onClick: handleOpenCashDeskAudit
                },
                {
                  key: 'cash-desk-audit-cashier-route',
                  label: t('Cash Closing Report'),
                  onClick: handleOpenDetailedCashDeskAuditReport
                },
                {
                  key: 'cash-desk-detailed-breakdown',
                  label: t('Cash Desk Detailed Breakdown'),
                  onClick: handleOpenCashDeskDetailedBreakdown
                },
                {
                  key: 'bank-deposit-summary',
                  label: t('Bank deposit summary'),
                  onClick: handleOpenBankDepositSummary
                },
                {
                  key: 'receipt-detail-report',
                  label: t('Receipt detail report'),
                  onClick: handleOpenReceiptDetailReport
                },
                {
                  key: 'cash-desk-accounting-summary-report',
                  label: t('Detailed cash desk accounting summary'),
                  onClick: handleOpenCashDeskAccountingSummaryReport
                },
                {
                  key: 'cash-desk-accounting-summary-report-compact',
                  label: t('Cash desk accounting summary by account'),
                  onClick: handleOpenCashDeskAccountingSummaryReportCompact
                },
                {
                  key: 'customer-account-statement',
                  label: t('Customer account statement'),
                  onClick: openSupervisorCustomerStatement
                }
              ]
            }}
            trigger={['click']}
          >
            <Button className="cashier-supervisor-reports-button">
              <ReportIcon /> {t('Reports')}
            </Button>
          </Dropdown>
        </Space>
      </div>

      <Table
        rowKey="id"
        columns={cashierColumns}
        dataSource={transferRows}
        size="small"
        bordered
        className="cashier-supervisor-table cashier-supervisor-cash-desk-table"
        loading={transferLoading}
        pagination={{
          current: transferPagination.current,
          pageSize: transferPagination.pageSize,
          total: transferTotal,
          showSizeChanger: true,
          pageSizeOptions: ['10', '25', '50', '100']
        }}
        onChange={handleTableChange}
        scroll={{ x: 900, y: transferScrollY }}
        rowClassName={record => selectedCashierRow && selectedCashierRow.id === record.id
          ? 'cashier-supervisor-selected-row'
          : 'cashier-supervisor-cash-desk-row'}
        onRow={record => ({
          onClick: () => setSelectedCashierRow(record)
        })}
      />
    </Card>
  );

  const premiumTabContent = (
    <Card size="small">
      <div className="cashier-supervisor-toolbar cashier-supervisor-spaced-toolbar">
        <Space>
          <Button
            className="cashier-supervisor-outline-button"
            onClick={() => loadSupervisorPaidPremiums({
              pagination: { current: 1, pageSize: paidPremiumPagination.pageSize }
            })}
            loading={paidPremiumLoading}
            disabled={!selectedCashierRow}
          >
            <RefreshIcon />
            {t('Refresh')}
          </Button>
          <Button
            type="primary"
            className="cashier-supervisor-export-button"
            onClick={exportPaidPremiums}
            loading={paidPremiumExportLoading}
            disabled={!selectedCashierRow || paidPremiumRows.length === 0}
          >
            <ExportIcon />
            {t('Export')}
          </Button>
        </Space>
      </div>
        <Table
          rowKey="id"
          columns={supervisorPaidPremiumColumns}
        dataSource={paidPremiumRows}
        size="small"
        bordered
        className="cashier-supervisor-table"
        loading={paidPremiumLoading}
        pagination={{
          current: paidPremiumPagination.current,
          pageSize: paidPremiumPagination.pageSize,
          total: paidPremiumTotal,
          showSizeChanger: true,
          pageSizeOptions: ['15', '25', '50', '100']
        }}
        onChange={pagination => loadSupervisorPaidPremiums({
          pagination: { current: pagination.current, pageSize: pagination.pageSize }
        })}
        scroll={{ x: 1540, y: transferScrollY }}
        rowClassName={record => String(record.id) === String(paidPremiumSelectedRowKey)
          ? 'cashier-supervisor-selected-row'
          : ''}
        onRow={record => ({
          onClick: () => setPaidPremiumSelectedRowKey(record.id)
        })}
        expandable={{
          rowExpandable: record => getSupervisorAppliedInstallments(record).length > 0,
          expandedRowRender: record => renderPaidPremiumSummary(record)
        }}
      />
    </Card>
  );

  const transitPremiumTabContent = (
    <Card size="small">
      <div className="cashier-supervisor-toolbar cashier-supervisor-spaced-toolbar">
        <Space>
          <Button
            className="cashier-supervisor-outline-button"
            onClick={() => loadSupervisorTransitPremiums({
              pagination: { current: 1, pageSize: transitPremiumPagination.pageSize }
            })}
            loading={transitPremiumLoading}
            disabled={!selectedCashierRow}
          >
            <RefreshIcon />
            {t('Refresh')}
          </Button>
          <Button
            type="primary"
            className="cashier-supervisor-export-button"
            onClick={exportTransitPremiums}
            loading={transitPremiumExportLoading}
            disabled={!selectedCashierRow || transitPremiumRows.length === 0}
          >
            <ExportIcon />
            {t('Export')}
          </Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        columns={supervisorTransitPremiumColumns}
        dataSource={transitPremiumRows}
        size="small"
        bordered
        className="cashier-supervisor-table cashier-supervisor-transit-premium-table"
        loading={transitPremiumLoading}
        pagination={{
          current: transitPremiumPagination.current,
          pageSize: transitPremiumPagination.pageSize,
          total: transitPremiumTotal,
          showSizeChanger: true,
          pageSizeOptions: ['15', '25', '50', '100']
        }}
        onChange={pagination => loadSupervisorTransitPremiums({
          pagination: { current: pagination.current, pageSize: pagination.pageSize }
        })}
        scroll={{ x: 1320, y: transferScrollY }}
      />
    </Card>
  );

  const bankDepositTabContent = (
    <Card size="small">
      <div className="cashier-supervisor-toolbar cashier-supervisor-spaced-toolbar">
        <Space>
          <Button
            className="cashier-supervisor-outline-button"
            onClick={() => loadSupervisorBankDeposits({
              pagination: { current: 1, pageSize: bankDepositPagination.pageSize }
            })}
            loading={bankDepositLoading}
            disabled={!selectedCashierRow}
          >
            <RefreshIcon />
            {t('Refresh')}
          </Button>
          <Button
            type="primary"
            className="cashier-supervisor-export-button"
            onClick={exportBankDeposits}
            loading={bankDepositExportLoading}
            disabled={!selectedCashierRow}
          >
            <ExportIcon />
            {t('Export')}
          </Button>
        </Space>
      </div>
      <Table
        rowKey="id"
        columns={supervisorTransitPremiumColumns}
        dataSource={bankDepositRows}
        size="small"
        bordered
        className="cashier-supervisor-table cashier-supervisor-transit-premium-table"
        loading={bankDepositLoading}
        pagination={{
          current: bankDepositPagination.current,
          pageSize: bankDepositPagination.pageSize,
          total: bankDepositTotal,
          showSizeChanger: true,
          pageSizeOptions: ['15', '25', '50', '100']
        }}
        onChange={pagination => loadSupervisorBankDeposits({
          pagination: { current: pagination.current, pageSize: pagination.pageSize }
        })}
        scroll={{ x: 1320, y: transferScrollY }}
      />
    </Card>
  );

  return (
    <div className="cashier-supervisor-shell" ref={shellRef}>
      <Spin
        spinning={quickSearchMovementNavigationLoading}
        fullscreen
        tip={t('Loading movement...')}
      />
        <Layout className="cashier-supervisor-layout">
          <div className="cashier-supervisor-north">
            {renderStatusBar()}
          </div>

          <div className="cashier-supervisor-center" ref={mainViewportRef}>
          <div className="cashier-supervisor-view">
          <div className="cashier-supervisor-tab-bar" role="tablist">
            <button type="button" role="tab" aria-selected={activeTab === 'cash-desks'} className={`cashier-supervisor-tab${activeTab === 'cash-desks' ? ' active' : ''}`} onClick={() => setActiveTab('cash-desks')}>
              <CashierIcon /> {t('Cash desks')}
            </button>
            <button type="button" role="tab" aria-selected={activeTab === 'details'} disabled={!selectedCashierRow} className={`cashier-supervisor-tab${activeTab === 'details' ? ' active' : ''}`} onClick={() => setActiveTab('details')}>
              <SummaryIcon /> {t('Cash desk details')}
            </button>
            <button type="button" role="tab" aria-selected={activeTab === 'premiums'} disabled={!selectedCashierRow} className={`cashier-supervisor-tab${activeTab === 'premiums' ? ' active' : ''}`} onClick={() => setActiveTab('premiums')}>
              <PremiumIcon /> {t('Paid premiums')}
            </button>
            <button type="button" role="tab" aria-selected={activeTab === 'transit-premiums'} disabled={!selectedCashierRow} className={`cashier-supervisor-tab${activeTab === 'transit-premiums' ? ' active' : ''}`} onClick={() => setActiveTab('transit-premiums')}>
              <DepositIcon /> {t('Transit premiums')}
            </button>
            <button type="button" role="tab" aria-selected={activeTab === 'bank-deposits'} disabled={!selectedCashierRow} className={`cashier-supervisor-tab${activeTab === 'bank-deposits' ? ' active' : ''}`} onClick={() => setActiveTab('bank-deposits')}>
              <BankIcon /> {t('Bank deposits')}
            </button>
            <button type="button" role="tab" aria-selected={activeTab === 'quick-search'} className={`cashier-supervisor-tab${activeTab === 'quick-search' ? ' active' : ''}`} onClick={() => setActiveTab('quick-search')}>
              <SearchIcon /> {t('Quick search')}
            </button>
          </div>
          <div className="cashier-supervisor-tab-content" role="tabpanel">
            {activeTab === 'cash-desks'
              ? cashDeskTabContent
              : activeTab === 'details'
                ? supervisorMovementContent
                : activeTab === 'premiums'
                  ? premiumTabContent
                  : activeTab === 'transit-premiums'
                  ? transitPremiumTabContent
                  : activeTab === 'bank-deposits'
                    ? bankDepositTabContent
                    : supervisorQuickSearchContent}
          </div>
          <Modal
            title={t('Customer account statement')}
            open={customerStatementVisible}
            onCancel={() => setCustomerStatementVisible(false)}
            footer={null}
            destroyOnClose={false}
          >
            <Form
              form={customerStatementForm}
              layout="vertical"
              onFinish={generateSupervisorCustomerStatement}
            >
              <Form.Item
                label={t('Contact')}
                name="holderId"
              >
                <Select
                  allowClear
                  showSearch
                  filterOption={false}
                  loading={quickSearchPayerLoading}
                  onSearch={searchQuickSearchPayers}
                  optionLabelProp="label"
                  placeholder={t('Type a payer name, identification or id')}
                  notFoundContent={quickSearchPayerLoading ? t('Loading') : t('Type at least 3 characters')}
                >
                  {quickSearchPayerOptions.map(item => (
                    <Option key={item.id} value={item.id} label={item.name}>
                      <div>
                        <div>{item.name}</div>
                        <div style={{ fontSize: 11, color: '#8c8c8c' }}>
                          {`${t('ID')}: ${item.id}${item.identification ? ` | ${item.identification}` : ''}`}
                        </div>
                      </div>
                    </Option>
                  ))}
                </Select>
              </Form.Item>

              <Form.Item
                label={t('Policy')}
                name="policyId"
              >
                <Select
                  showSearch
                  allowClear
                  filterOption={false}
                  loading={supervisorPolicyLoading}
                  onSearch={searchSupervisorStatementPolicies}
                  optionLabelProp="label"
                  placeholder={t('Search by policy id or code')}
                  notFoundContent={t('No policies found')}
                >
                  {supervisorPolicyOptions.map(item => (
                    <Option key={item.value} value={item.value} label={item.policyCode} policyCode={item.policyCode}>
                      <div style={{ lineHeight: 1.25 }}>
                        <div>{item.policyCode}</div>
                        <div style={{ color: '#8c8c8c', fontSize: 11 }}>{item.validity} | #{item.value}</div>
                      </div>
                    </Option>
                  ))}
                </Select>
              </Form.Item>

              <Form.Item label={t('Date filter')}>
                <Switch
                  checked={customerStatementDateMode === 'cutoff'}
                  checkedChildren={t('Cutoff')}
                  unCheckedChildren={t('Range')}
                  onChange={checked => {
                    const nextMode = checked ? 'cutoff' : 'range';
                    setCustomerStatementDateMode(nextMode);
                    customerStatementForm.setFieldsValue({
                      FechaCorte: nextMode === 'cutoff' ? getDatePickerValue(new Date()) : undefined,
                      FechaDesde: undefined,
                      FechaHasta: undefined
                    });
                  }}
                />
              </Form.Item>

              {customerStatementDateMode === 'cutoff' ? (
                <Form.Item
                  label={t('Cutoff date')}
                  name="FechaCorte"
                  rules={[{ required: true, message: t('Please select a cutoff date') }]}
                >
                  <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                </Form.Item>
              ) : (
                <Row gutter={8}>
                  <Col span={12}>
                    <Form.Item
                      label={t('From')}
                      name="FechaDesde"
                      rules={[{ required: true, message: t('Please select the start date') }]}
                    >
                      <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      label={t('To')}
                      name="FechaHasta"
                      dependencies={['FechaDesde']}
                      rules={[{ required: true, message: t('Please select the end date') }, ({ getFieldValue }) => ({
                        validator(_, value) {
                          const from = getFieldValue('FechaDesde');
                          if (!value || !from || value.isSame(from) || value.isAfter(from)) return Promise.resolve();
                          return Promise.reject(new Error(t('The end date must be on or after the start date')));
                        }
                      })]}
                    >
                      <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                    </Form.Item>
                  </Col>
                </Row>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <Button onClick={() => setCustomerStatementVisible(false)}>
                  {t('Cancel')}
                </Button>
                <Button type="primary" htmlType="submit">
                  {t('Generate')}
                </Button>
              </div>
            </Form>
          </Modal>

          <Modal
            title={t('Installment detail')}
            open={installmentDetailVisible}
            onCancel={() => setInstallmentDetailVisible(false)}
            footer={null}
            width={760}
            destroyOnClose
          >
            {renderInstallmentDetailModalContent()}
          </Modal>
            </div>
          </div>
        </Layout>

        <Panel
          title={t('Cash desk search')}
          width={520}
          placement="right"
          onClose={() => setSearchVisible(false)}
          visible={searchVisible}
        >
          <Form form={form} layout="vertical">
            <Row gutter={16}>
              <Col span={24}>
                <Form.Item name="branch" label={t('Branch')}>
                  <Select allowClear showSearch optionFilterProp="label" placeholder={t('Select a branch')}>
                    {branches.map(item => (
                      <Option key={item.value} value={item.value} label={item.label}>
                        {item.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item name="cashier" label={t('Cashier User')}>
                  <Select
                    allowClear
                    showSearch
                    filterOption={false}
                    loading={cashierLoading}
                    onSearch={searchCashiers}
                    placeholder={t('Type at least 3 email characters')}
                    notFoundContent={cashierLoading ? t('Loading') : t('Type at least 3 email characters')}
                  >
                    {cashiers.map(item => (
                      <Option key={item.value} value={item.value}>
                        {item.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item name="cashDeskId" label={t('Cash desk id')}>
                  <InputNumber
                    min={0}
                    precision={0}
                    controls={false}
                    placeholder={t('Type cash desk id')}
                    style={{ width: '100%' }}
                  />
                </Form.Item>
              </Col>
              <Col span={24}>
                <Form.Item name="status" label={t('Status')}>
                  <Select allowClear placeholder={t('Select a status')}>
                    <Option value="0">{t('Opened')}</Option>
                    <Option value="1">{t('Closed')}</Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="dateFrom" label={t('Start date')}>
                  <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="dateTo" label={t('End date')}>
                  <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                </Form.Item>
              </Col>
            </Row>

            <Space style={{ display: 'flex', width: '100%' }}>
              <Button type="primary" onClick={handleSearchTransfers}>
                <SearchIcon /> {t('Search')}
              </Button>
              <Button onClick={handleClearTransfers}>
                {t('Clear')}
              </Button>
            </Space>
          </Form>
        </Panel>

        <Panel
          title={t('Movement filters')}
          className="cashier-supervisor-drawer"
          placement="right"
          width={360}
          onClose={() => setMovementFilterVisible(false)}
          visible={movementFilterVisible}
        >
          <Form form={movementFilterForm} layout="vertical" onFinish={applySupervisorMovementFilters}>
            <Form.Item name="pending" valuePropName="checked">
              <Checkbox>{t('Pending to execute')}</Checkbox>
            </Form.Item>
            <Form.Item label={t('Transfer ID')} name="transferId">
              <InputNumber min={1} precision={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label={t('Policy')} name="policy">
              <Input allowClear placeholder={t('Search by policy or code')} />
            </Form.Item>
            <Form.Item label={t('Client')} name="payerId">
              <Select
                allowClear
                showSearch
                filterOption={false}
                loading={movementPayerLoading}
                onSearch={searchMovementPayers}
                optionLabelProp="label"
                placeholder={t('Search client')}
                notFoundContent={movementPayerLoading ? t('Loading') : t('Type at least 3 characters')}
              >
                {movementPayerOptions.map(item => (
                  <Option key={item.id} value={item.id} label={item.name}>
                    <div>
                      <div>{item.name}</div>
                      <div style={{ fontSize: 11, color: '#8c8c8c' }}>
                        {`${t('ID')}: ${item.id}${item.identifier ? ` | ${item.identifier}` : ''}`}
                      </div>
                    </div>
                  </Option>
                ))}
              </Select>
            </Form.Item>
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item label={t('Min amount')} name="minAmount">
                  <InputNumber precision={2} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label={t('Maximum amount')} name="maxAmount">
                  <InputNumber precision={2} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item label={t('Income type')} name="incomeType">
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                options={movementIncomeTypes}
                placeholder={t('Select an income type')}
              />
            </Form.Item>
            <Space>
              <Button onClick={clearSupervisorMovementFilters}>{t('Clear')}</Button>
              <Button type="primary" onClick={() => movementFilterForm.submit()}>{t('Apply')}</Button>
            </Space>
          </Form>
        </Panel>

        <Panel
          title={t('Quick search filters')}
          className="cashier-supervisor-drawer"
          placement="right"
          width={380}
          onClose={() => setQuickSearchFilterVisible(false)}
          visible={quickSearchFilterVisible}
        >
          <Form form={quickSearchFilterForm} layout="vertical" onFinish={applySupervisorQuickSearchFilters}>
            <Form.Item label={t('Transfer ID')} name="transferId">
              <InputNumber min={1} precision={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label={t('Income type')} name="incomeType">
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                options={movementIncomeTypes}
                placeholder={t('Select an income type')}
              />
            </Form.Item>
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item label={t('Min amount')} name="minAmount">
                  <InputNumber precision={2} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label={t('Maximum amount')} name="maxAmount">
                  <InputNumber precision={2} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item label={t('Payer')} name="payer">
              <Select
                allowClear
                showSearch
                filterOption={false}
                loading={quickSearchPayerLoading}
                onSearch={searchQuickSearchPayers}
                optionLabelProp="label"
                placeholder={t('Type a payer name, identification or id')}
                notFoundContent={quickSearchPayerLoading ? t('Loading') : t('Type at least 3 characters')}
              >
                {quickSearchPayerOptions.map(item => (
                  <Option key={item.id} value={item.id} label={item.name}>
                    <div>
                      <div>{item.name}</div>
                      <div style={{ fontSize: 11, color: '#8c8c8c' }}>
                        {`${t('ID')}: ${item.id}${item.identification ? ` | ${item.identification}` : ''}`}
                      </div>
                    </div>
                  </Option>
                ))}
              </Select>
            </Form.Item>
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item label={t('Start date')} name="dateFrom">
                  <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label={t('End date')} name="dateTo">
                  <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                </Form.Item>
              </Col>
            </Row>
            <Space>
              <Button onClick={clearSupervisorQuickSearchFilters}>{t('Clear')}</Button>
              <Button type="primary" onClick={() => quickSearchFilterForm.submit()}>
                <SearchIcon /> {t('Search')}
              </Button>
            </Space>
          </Form>
        </Panel>
      </div>
  );
}
