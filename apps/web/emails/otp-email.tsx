import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Preview,
  Section,
  Text,
} from "react-email";
import { LOGO_URL } from "./brand";

interface OTPEmailProps {
  otp: string;
  userName?: string;
}

export function OTPEmail({ otp, userName }: OTPEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Your Flik code: {otp}</Preview>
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

          <Heading style={heading}>Your Flik code</Heading>

          {userName ? <Text style={paragraph}>Hi {userName},</Text> : null}

          <Text style={paragraph}>
            Enter this code to continue. It expires in 10 minutes.
          </Text>

          <Section style={codeSection}>
            <Text style={code}>{otp}</Text>
          </Section>

          <Text style={paragraph}>
            If you didn’t ask for this code, you can ignore this email.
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

const codeSection = {
  backgroundColor: "#f4f4f5",
  borderRadius: "8px",
  padding: "24px",
  margin: "24px 0",
  textAlign: "center" as const,
};

const code = {
  color: "#7c3aed",
  fontSize: "36px",
  fontWeight: "bold",
  letterSpacing: "8px",
  margin: "0",
};

const footer = {
  color: "#8898aa",
  fontSize: "12px",
  textAlign: "center" as const,
  marginTop: "32px",
};
