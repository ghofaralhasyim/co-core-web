export default defineNuxtRouteMiddleware(() => {
  const token = useCookie<string | null>("auth_token").value;
  
  if (!token) return navigateTo("/");
});