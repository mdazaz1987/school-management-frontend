import React, { ReactNode } from 'react';
import { Alert, Card, Col, Row, Spinner } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { Layout } from './Layout';
import { Sidebar } from './Sidebar';

interface PageProps {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  error?: string;
  onCloseError?: () => void;
  success?: string;
  onCloseSuccess?: () => void;
  loading?: boolean;
  children?: ReactNode;
}

/** Menu, heading, messages and content: the frame of every signed-in page. */
export const Page: React.FC<PageProps> = ({
  title, subtitle, actions, error, onCloseError, success, onCloseSuccess, loading, children,
}) => {
  const { t } = useLang();
  return (
    <Layout>
      <Row>
        <Col md={3} lg={2} className="px-0 d-none d-md-block d-print-none">
          <Sidebar />
        </Col>
        <Col md={9} lg={10} className="page-content py-2">
          <div className="page-heading mb-4 d-flex flex-wrap justify-content-between align-items-start gap-2">
            <div>
              <h2 className="mb-1">{title}</h2>
              {subtitle && <p className="text-muted mb-0">{subtitle}</p>}
            </div>
            {actions && <div className="d-flex flex-wrap gap-2 d-print-none">{actions}</div>}
          </div>
          {error && (
            <Alert variant="danger" dismissible={!!onCloseError} onClose={onCloseError}>
              {t(error)}
            </Alert>
          )}
          {success && (
            <Alert variant="success" dismissible={!!onCloseSuccess} onClose={onCloseSuccess}>
              {t(success)}
            </Alert>
          )}
          {loading ? <Loading /> : children}
        </Col>
      </Row>
    </Layout>
  );
};

export const Loading: React.FC = () => (
  <div className="text-center py-5">
    <Spinner animation="border" variant="primary" />
  </div>
);

export const Empty: React.FC<{ children: ReactNode; icon?: string }> = ({ children, icon = 'bi-inbox' }) => (
  <div className="text-center text-muted py-5">
    <i className={`bi ${icon} fs-1 opacity-50`}></i>
    <p className="mt-2 mb-0">{children}</p>
  </div>
);

export const StatCard: React.FC<{ label: ReactNode; value: ReactNode; icon: string; color?: string; onClick?: () => void }> = ({
  label, value, icon, color = 'primary', onClick,
}) => (
  <Card className="stat-card border-0 shadow-sm h-100" role={onClick ? 'button' : undefined} onClick={onClick}>
    <Card.Body className="d-flex justify-content-between align-items-center">
      <div>
        <div className="small text-muted mb-1">{label}</div>
        <h3 className="mb-0">{value}</h3>
      </div>
      <div className={`bg-${color} bg-opacity-10 p-3 rounded`}>
        <i className={`bi ${icon} fs-3 text-${color}`}></i>
      </div>
    </Card.Body>
  </Card>
);
