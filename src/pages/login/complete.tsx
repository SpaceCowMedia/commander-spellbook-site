import React, { useEffect, useState } from 'react';
import ErrorMessage from 'components/submission/ErrorMessage/ErrorMessage';
import ArtCircle from 'components/card/ArtCircle/ArtCircle';
import styles from './login.module.scss';
import SpellbookHead from 'components/layout/SpellbookHead/SpellbookHead';
import { useRouter } from 'next/router';
import TokenService from 'services/token.service';
import CookieService from 'services/cookie.service';
import { TokenApi, UsersApi } from '@space-cow-media/spellbook-client';
import { apiConfiguration } from 'services/api.service';
import { loadingErrorMessage } from 'lib/http/httpErrors';

function finalDestination(final: string | string[] | undefined): string {
  const path = (Array.isArray(final) ? final[0] : final)?.trim().replace(/^\/+/, '');
  if (!path || /^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith('\\')) {
    return '/';
  }
  return `/${path}`;
}

const Login: React.FC = () => {
  const [error, setError] = useState('');
  const router = useRouter();

  useEffect(() => {
    if (!router.isReady) {
      return;
    }
    const code = router.query.code;

    if (code) {
      const configuration = apiConfiguration();
      const tokensApi = new TokenApi(configuration);
      tokensApi
        .tokenCreate({
          tokenObtainPairRequest: {
            code: code instanceof Array ? code[0] : code,
          },
        })
        .then((data) => {
          TokenService.setToken(data);
          const decodedToken = TokenService.decodeJwt(data.access);
          if (decodedToken) {
            const usersApi = new UsersApi(configuration);
            return usersApi.usersRetrieve({ id: decodedToken.user_id }).then((user) => {
              CookieService.set('csbUsername', user.username, 'month');
              CookieService.set('csbUserId', user.id, 'month');
              if (user.isStaff) {
                CookieService.set('csbIsStaff', 'true', 'month');
              }
              router.push(finalDestination(router.query.final));
            });
          }
        })
        .catch(async (err) => setError(await loadingErrorMessage(err)));
    }
  }, [router.isReady]);

  return (
    <>
      <SpellbookHead title="Logging in." description="Logging in..." />
      <div className={`static-page ${styles.reportErrorContainer}`}>
        <ArtCircle cardName="Kethis, the Hidden Hand" className="m-auto md:block hidden" />
        <h1 className="heading-title">Logging in...</h1>
        <p className="text-center">You will be redirected automatically once the login is complete.</p>
        <ErrorMessage announced>{error}</ErrorMessage>
      </div>
    </>
  );
};

export default Login;
