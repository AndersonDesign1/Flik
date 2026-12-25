import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "react-email";
import { LOGO_URL } from "./brand";

interface ResetPasswordProps {
  url: string;
  userName?: string;
}

export function ResetPassword({ url, userName }: ResetPasswordProps) {
  return (
    <Html>
      <Head />
      <Preview>Reset your Flik password</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={logoSection}>
            <Img
              alt="Flik"
              height="32"
              src={LOGO_URL}
              style={logo}
              width="99"
            />
          </Section>

          <Heading style={heading}>Reset your password</Heading>

          {userName ? <Text style={paragraph}>Hi {userName},</Text> : null}

          <Text style={paragraph}>
            Use the button below to choose a new password.
          </Text>

          <Section style={buttonSection}>
            <Button href={url} style={button}>
              Reset password
            </Button>
          </Section>

          <Text style={smallText}>Or copy and paste this link:</Text>
          <Link href={url} style={link}>
            {url}
          </Link>

          <Text style={smallText}>
            This link expires in 1 hour. If you didn’t ask to reset your
            password, you can ignore this email.
          </Text>

          <Text style={paragraph}>— The Flik team</Text>

          <Text style={footer}>
            © {new Date().getFullYear()} Flik. All rights reserved.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const main = {
  backgroundColor: "#f6f9fc",
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Ubuntu, sans-serif',
};

const container = {
  backgroundColor: "#ffffff",
  margin: "0 auto",
  padding: "40px 20px",
  borderRadius: "8px",
  maxWidth: "465px",
};

const logoSection = {
  textAlign: "center" as const,
  marginBottom: "32px",
};

const logo = {
  display: "inline-block",
};

const heading = {
  color: "#1a1a1a",
  fontSize: "24px",
  fontWeight: "600",
  textAlign: "center" as const,
  margin: "0 0 24px",
};

const paragraph = {
  color: "#525f7f",
  fontSize: "16px",
  lineHeight: "26px",
  margin: "0 0 16px",
};

const buttonSection = {
  textAlign: "center" as const,
  margin: "32px 0",
};

const button = {
  backgroundColor: "#7c3aed",
  color: "#ffffff",
  fontSize: "16px",
  fontWeight: "600",
  textDecoration: "none",
  padding: "14px 32px",
  borderRadius: "8px",
  display: "inline-block",
};

const smallText = {
  color: "#525f7f",
  fontSize: "14px",
  lineHeight: "24px",
  margin: "0 0 16px",
};

const link = {
  color: "#7c3aed",
  fontSize: "14px",
  wordBreak: "break-all" as const,
};

const footer = {
  color: "#8898aa",
  fontSize: "12px",
  textAlign: "center" as const,
  marginTop: "32px",
};
