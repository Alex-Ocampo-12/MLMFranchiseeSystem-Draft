import { Redirect, type Href } from "expo-router";
export default function AdministrationRoute() {
  return <Redirect href={"/administration/users" as Href} />;
}
