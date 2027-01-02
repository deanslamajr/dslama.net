import { NextPage } from 'next';
import Router from 'next/router';
import { Box, Button, Main, Text } from 'grommet';
import { Form as FinalForm } from 'react-final-form';
import styled from 'styled-components';

import { SeoHead } from './SeoHead';
import { initialLoginValues, LoginFields, useLogin } from './LoginForm';
import {
  useFetchViewerQuery,
  useLogoutMutation,
} from '../graphql/generated/ops';

const Heading = styled.h1`
  margin: 3rem 2rem 2rem;
  font-size: 1.1rem;
  font-weight: normal;
  text-align: center;
`;

export const LoginPage: NextPage = () => {
  const { data: viewerData } = useFetchViewerQuery({
    ssr: false,
    fetchPolicy: 'network-only',
  });
  const [logout] = useLogoutMutation({ refetchQueries: ['FetchViewer'] });
  const { loading, onSubmit, displayMessage } = useLogin({
    onSuccessfulLogin: () => Router.push('/'),
  });

  return (
    <>
      <SeoHead
        title="dslama.net - login"
        description="Log in to edit the site"
        path="/login"
        noIndex
      />
      <Main align="center">
        <Heading>login</Heading>
        {viewerData?.viewer ? (
          <Box gap="medium" align="center">
            <Text>Logged in as {viewerData.viewer.username}.</Text>
            <Button label="logout" onClick={() => logout()} />
          </Box>
        ) : (
          <FinalForm
            onSubmit={onSubmit}
            initialValues={initialLoginValues}
            render={({ handleSubmit, pristine, submitting }) => (
              <form onSubmit={handleSubmit}>
                <Box width="medium" gap="small">
                  <LoginFields message={displayMessage} />
                  <Button
                    type="submit"
                    primary
                    label="login"
                    disabled={pristine || submitting || loading}
                  />
                </Box>
              </form>
            )}
          />
        )}
      </Main>
    </>
  );
};
