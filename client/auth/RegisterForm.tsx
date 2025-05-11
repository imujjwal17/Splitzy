type AuthFormProps = {
  type: "login" | "register"; // or just `string` if you want to be loose
};

const AuthForm = ({ type }: AuthFormProps) => {
  return (
    <div>
      <h1>{type === "register" ? "Register" : "Login"}</h1>
      {/* your form goes here */}
    </div>
  );
};

export default AuthForm;
