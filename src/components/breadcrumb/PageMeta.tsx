import Head from "expo-router/head";
export function PageMeta({ title }: { title: string }) {
  return (
    <Head>
      <title>{title + " | MLM Franchise Manager"}</title>
      <meta
        name="description"
        content="Marinduqueño’s Litson Manok franchise management and operations."
      />
      <meta name="robots" content="noindex,nofollow" />
    </Head>
  );
}
