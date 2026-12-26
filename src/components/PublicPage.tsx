import React, { ReactNode } from 'react';
import { Card, Col, Container, Row } from 'react-bootstrap';
import { useLang } from '../contexts/LangContext';
import { useSchool } from '../contexts/SchoolContext';
import { resolveUrl } from '../services/api';
import { LanguageMenu } from './LanguageMenu';

/** Frame of the pages people see before they are signed in. */
export const PublicPage: React.FC<{ title?: ReactNode; subtitle?: ReactNode; children: ReactNode; wide?: boolean; noSchool?: boolean }> = ({
  title, subtitle, children, wide, noSchool,
}) => {
  const { school, setup, appName } = useSchool();
  const { t } = useLang();
  // The main login page belongs to no school, even in a browser that was used for one
  const logo = noSchool ? null : (school || setup?.school)?.logo;
  return (
    <div className="public-page min-vh-100 d-flex align-items-center py-4">
      <Container>
        <Row className="justify-content-center">
          <Col md={wide ? 10 : 8} lg={wide ? 8 : 6} xl={wide ? 7 : 5}>
            <Card className="shadow-lg border-0">
              <Card.Body className="p-4 p-md-5">
                <div className="d-flex justify-content-end">
                  <LanguageMenu />
                </div>
                <div className="text-center mb-4">
                  {logo ? (
                    <img src={resolveUrl(logo)} alt="" style={{ height: 72, maxWidth: '100%', objectFit: 'contain' }} />
                  ) : (
                    <i className="bi bi-mortarboard-fill text-primary" style={{ fontSize: '3rem' }}></i>
                  )}
                  <h2 className="mt-3 mb-2">{title || (noSchool ? setup?.productName : appName) || t('School portal')}</h2>
                  {subtitle && <p className="text-muted mb-0">{subtitle}</p>}
                </div>
                {children}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
};
