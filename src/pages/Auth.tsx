// import { useState } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import { Scan, Mail, Lock, User, Eye, EyeOff, AlertCircle, Loader2 } from "lucide-react";
// import { supabase } from "@/integrations/supabase/client";

// type Mode = "signin" | "signup";

// export default function Auth() {
//   const navigate = useNavigate();
//   const [mode, setMode] = useState<Mode>("signin");
//   const [displayName, setDisplayName] = useState("");
//   const [email, setEmail]       = useState("");
//   const [password, setPassword] = useState("");
//   const [showPw, setShowPw]     = useState(false);
//   const [error, setError]       = useState<string | null>(null);
//   const [info, setInfo]         = useState<string | null>(null);
//   const [loading, setLoading]   = useState(false);

//   const reset = () => { setError(null); setInfo(null); };

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     reset();
//     setLoading(true);

//     if (mode === "signup") {
//       const { error } = await supabase.auth.signUp({
//         email,
//         password,
//         options: {
//           data: { display_name: displayName },
//           emailRedirectTo: window.location.origin,
//         },
//       });
//       if (error) { setError(error.message); }
//       else {
//         setInfo("Check your email for a confirmation link, then sign in.");
//         setMode("signin");
//       }
//     } else {
//       const { error } = await supabase.auth.signInWithPassword({ email, password });
//       if (error) { setError(error.message); }
//       else { navigate("/dashboard"); }
//     }

//     setLoading(false);
//   };

//   const switchMode = () => {
//     reset();
//     setMode(m => m === "signin" ? "signup" : "signin");
//   };

//   return (
//     <div className="min-h-screen flex items-center justify-center bg-hero grid-overlay px-4 pt-16">
//       {/* Corner brackets */}
//       <div className="absolute top-24 left-8 w-8 h-8 border-t-2 border-l-2 border-primary/30 hidden md:block" />
//       <div className="absolute top-24 right-8 w-8 h-8 border-t-2 border-r-2 border-primary/30 hidden md:block" />
//       <div className="absolute bottom-8 left-8 w-8 h-8 border-b-2 border-l-2 border-primary/30 hidden md:block" />
//       <div className="absolute bottom-8 right-8 w-8 h-8 border-b-2 border-r-2 border-primary/30 hidden md:block" />

//       <div className="w-full max-w-md">
//         {/* Logo */}
//         <div className="text-center mb-8">
//           <Link to="/" className="inline-flex items-center gap-2 mb-4 group">
//             <Scan className="w-7 h-7 text-primary animate-pulse-cyan" />
//             <span className="font-mono font-bold text-xl tracking-widest text-foreground">
//               INFRA<span className="text-primary">SCAN</span>
//             </span>
//           </Link>
//           <p className="text-muted-foreground text-sm">
//             {mode === "signin" ? "Sign in to access your dashboard" : "Create an account to get started"}
//           </p>
//         </div>

//         {/* Card */}
//         <div className="rounded-2xl border border-border bg-surface-1/80 backdrop-blur p-8 shadow-xl">
//           {/* Tab switcher */}
//           <div className="flex rounded-lg border border-border bg-background p-1 mb-6">
//             {(["signin", "signup"] as Mode[]).map((m) => (
//               <button
//                 key={m}
//                 onClick={() => { reset(); setMode(m); }}
//                 className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
//                   mode === m
//                     ? "bg-primary text-primary-foreground shadow-sm"
//                     : "text-muted-foreground hover:text-foreground"
//                 }`}
//               >
//                 {m === "signin" ? "Sign In" : "Sign Up"}
//               </button>
//             ))}
//           </div>

//           {/* Alerts */}
//           {error && (
//             <div className="flex items-start gap-2 p-3 rounded-lg bg-severity-severe/10 border border-severity-severe/30 text-severity-severe text-sm mb-4">
//               <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
//               {error}
//             </div>
//           )}
//           {info && (
//             <div className="flex items-start gap-2 p-3 rounded-lg bg-primary/10 border border-primary/30 text-primary text-sm mb-4">
//               <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
//               {info}
//             </div>
//           )}

//           <form onSubmit={handleSubmit} className="space-y-4">
//             {/* Display name (signup only) */}
//             {mode === "signup" && (
//               <div className="space-y-1.5">
//                 <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
//                   Display Name
//                 </label>
//                 <div className="relative">
//                   <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
//                   <input
//                     type="text"
//                     value={displayName}
//                     onChange={e => setDisplayName(e.target.value)}
//                     placeholder="Your name"
//                     required
//                     className="w-full h-11 pl-10 pr-4 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all"
//                   />
//                 </div>
//               </div>
//             )}

//             {/* Email */}
//             <div className="space-y-1.5">
//               <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
//                 Email Address
//               </label>
//               <div className="relative">
//                 <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
//                 <input
//                   type="email"
//                   value={email}
//                   onChange={e => setEmail(e.target.value)}
//                   placeholder="you@example.com"
//                   required
//                   className="w-full h-11 pl-10 pr-4 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all"
//                 />
//               </div>
//             </div>

//             {/* Password */}
//             <div className="space-y-1.5">
//               <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
//                 Password
//               </label>
//               <div className="relative">
//                 <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
//                 <input
//                   type={showPw ? "text" : "password"}
//                   value={password}
//                   onChange={e => setPassword(e.target.value)}
//                   placeholder={mode === "signup" ? "Min 6 characters" : "Your password"}
//                   required
//                   minLength={6}
//                   className="w-full h-11 pl-10 pr-11 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all"
//                 />
//                 <button
//                   type="button"
//                   onClick={() => setShowPw(p => !p)}
//                   className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
//                 >
//                   {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
//                 </button>
//               </div>
//             </div>

//             <button
//               type="submit"
//               disabled={loading}
//               className="w-full h-11 flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed transition-all glow-cyan mt-2"
//             >
//               {loading
//                 ? <><Loader2 className="w-4 h-4 animate-spin" /> Processing…</>
//                 : mode === "signin" ? "Sign In" : "Create Account"
//               }
//             </button>
//           </form>

//           <div className="mt-6 text-center text-sm text-muted-foreground">
//             {mode === "signin" ? "Don't have an account? " : "Already have an account? "}
//             <button
//               onClick={switchMode}
//               className="text-primary hover:underline font-medium"
//             >
//               {mode === "signin" ? "Sign Up" : "Sign In"}
//             </button>
//           </div>
//         </div>

//         <p className="text-center text-xs text-muted-foreground mt-6">
//           <Link to="/" className="hover:text-primary transition-colors">← Back to Home</Link>
//         </p>
//       </div>
//     </div>
//   );
// }













// import { useState } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import {
//   Scan,
//   Mail,
//   Lock,
//   User,
//   Eye,
//   EyeOff,
//   AlertCircle,
//   Loader2,
// } from "lucide-react";

// type Mode = "signin" | "signup";

// const BACKEND_URL = "http://127.0.0.1:5000";

// type AuthResponse = {
//   success?: boolean;
//   message?: string;
//   error?: string;
//   user?: {
//     id: number;
//     display_name: string;
//     email: string;
//   };
// };

// export default function Auth() {
//   const navigate = useNavigate();

//   const [mode, setMode] = useState<Mode>("signin");

//   const [displayName, setDisplayName] = useState("");
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");

//   const [showPw, setShowPw] = useState(false);

//   const [error, setError] = useState<string | null>(null);
//   const [info, setInfo] = useState<string | null>(null);

//   const [loading, setLoading] = useState(false);

//   const reset = () => {
//     setError(null);
//     setInfo(null);
//   };

//   // ============================================================
//   // SIGN UP
//   // ============================================================

//   const signup = async () => {
//     if (!displayName.trim()) {
//       setError("Please enter your name.");
//       return;
//     }

//     if (!email.trim()) {
//       setError("Please enter your email address.");
//       return;
//     }

//     if (password.length < 6) {
//       setError("Password must contain at least 6 characters.");
//       return;
//     }

//     const response = await fetch(
//       `${BACKEND_URL}/auth/signup`,
//       {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify({
//           display_name: displayName.trim(),
//           email: email.trim().toLowerCase(),
//           password,
//         }),
//       }
//     );

//     const responseText = await response.text();

//     let data: AuthResponse;

//     try {
//       data = JSON.parse(responseText);
//     } catch {
//       throw new Error(
//         `Backend returned an invalid response (${response.status}).`
//       );
//     }

//     if (!response.ok || !data.success) {
//       throw new Error(
//         data.error ||
//           data.message ||
//           "Unable to create account."
//       );
//     }

//     setInfo(
//       "Account created successfully. You can now sign in."
//     );

//     // Clear signup fields
//     setDisplayName("");
//     setPassword("");

//     // Switch to sign in
//     setMode("signin");
//   };

//   // ============================================================
//   // SIGN IN
//   // ============================================================

//   const signin = async () => {
//     if (!email.trim()) {
//       setError("Please enter your email address.");
//       return;
//     }

//     if (!password) {
//       setError("Please enter your password.");
//       return;
//     }

//     const response = await fetch(
//       `${BACKEND_URL}/auth/login`,
//       {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify({
//           email: email.trim().toLowerCase(),
//           password,
//         }),
//       }
//     );

//     const responseText = await response.text();

//     let data: AuthResponse;

//     try {
//       data = JSON.parse(responseText);
//     } catch {
//       throw new Error(
//         `Backend returned an invalid response (${response.status}).`
//       );
//     }

//     if (!response.ok || !data.success) {
//       throw new Error(
//         data.error ||
//           data.message ||
//           "Invalid email or password."
//       );
//     }

//     // ==========================================================
//     // SAVE LOGGED-IN USER
//     // ==========================================================

//     if (data.user) {
//       localStorage.setItem(
//         "infrascan_user",
//         JSON.stringify(data.user)
//       );
//     }

//     // ==========================================================
//     // GO TO DASHBOARD
//     // ==========================================================

//     navigate("/dashboard");
//   };

//   // ============================================================
//   // SUBMIT
//   // ============================================================

//   const handleSubmit = async (
//     e: React.FormEvent
//   ) => {
//     e.preventDefault();

//     reset();
//     setLoading(true);

//     try {
//       if (mode === "signup") {
//         await signup();
//       } else {
//         await signin();
//       }
//     } catch (err) {
//       console.error("Authentication error:", err);

//       setError(
//         err instanceof Error
//           ? err.message
//           : "Something went wrong. Please try again."
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   // ============================================================
//   // SWITCH SIGN IN / SIGN UP
//   // ============================================================

//   const switchMode = () => {
//     reset();

//     setMode((currentMode) =>
//       currentMode === "signin"
//         ? "signup"
//         : "signin"
//     );

//     setPassword("");
//   };

//   // ============================================================
//   // UI
//   // ============================================================

//   return (
//     <div className="min-h-screen flex items-center justify-center bg-hero grid-overlay px-4 pt-16">

//       {/* Corner brackets */}

//       <div className="absolute top-24 left-8 w-8 h-8 border-t-2 border-l-2 border-primary/30 hidden md:block" />

//       <div className="absolute top-24 right-8 w-8 h-8 border-t-2 border-r-2 border-primary/30 hidden md:block" />

//       <div className="absolute bottom-8 left-8 w-8 h-8 border-b-2 border-l-2 border-primary/30 hidden md:block" />

//       <div className="absolute bottom-8 right-8 w-8 h-8 border-b-2 border-r-2 border-primary/30 hidden md:block" />

//       <div className="w-full max-w-md">

//         {/* ====================================================
//             LOGO
//         ==================================================== */}

//         <div className="text-center mb-8">

//           <Link
//             to="/"
//             className="inline-flex items-center gap-2 mb-4 group"
//           >
//             <Scan className="w-7 h-7 text-primary animate-pulse-cyan" />

//             <span className="font-mono font-bold text-xl tracking-widest text-foreground">
//               INFRA<span className="text-primary">SCAN</span>
//             </span>
//           </Link>

//           <p className="text-muted-foreground text-sm">
//             {mode === "signin"
//               ? "Sign in to access your dashboard"
//               : "Create an account to get started"}
//           </p>

//         </div>

//         {/* ====================================================
//             CARD
//         ==================================================== */}

//         <div className="rounded-2xl border border-border bg-surface-1/80 backdrop-blur p-8 shadow-xl">

//           {/* ==================================================
//               TAB SWITCHER
//           ================================================== */}

//           <div className="flex rounded-lg border border-border bg-background p-1 mb-6">

//             {(["signin", "signup"] as Mode[]).map(
//               (m) => (
//                 <button
//                   key={m}
//                   type="button"
//                   onClick={() => {
//                     reset();
//                     setMode(m);
//                   }}
//                   className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
//                     mode === m
//                       ? "bg-primary text-primary-foreground shadow-sm"
//                       : "text-muted-foreground hover:text-foreground"
//                   }`}
//                 >
//                   {m === "signin"
//                     ? "Sign In"
//                     : "Sign Up"}
//                 </button>
//               )
//             )}

//           </div>

//           {/* ==================================================
//               ERROR
//           ================================================== */}

//           {error && (
//             <div className="flex items-start gap-2 p-3 rounded-lg bg-severity-severe/10 border border-severity-severe/30 text-severity-severe text-sm mb-4">

//               <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />

//               <span>{error}</span>

//             </div>
//           )}

//           {/* ==================================================
//               SUCCESS / INFO
//           ================================================== */}

//           {info && (
//             <div className="flex items-start gap-2 p-3 rounded-lg bg-primary/10 border border-primary/30 text-primary text-sm mb-4">

//               <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />

//               <span>{info}</span>

//             </div>
//           )}

//           {/* ==================================================
//               FORM
//           ================================================== */}

//           <form
//             onSubmit={handleSubmit}
//             className="space-y-4"
//           >

//             {/* ==================================================
//                 DISPLAY NAME
//             ================================================== */}

//             {mode === "signup" && (
//               <div className="space-y-1.5">

//                 <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
//                   Display Name
//                 </label>

//                 <div className="relative">

//                   <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />

//                   <input
//                     type="text"
//                     value={displayName}
//                     onChange={(e) =>
//                       setDisplayName(e.target.value)
//                     }
//                     placeholder="Your name"
//                     required
//                     className="w-full h-11 pl-10 pr-4 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all"
//                   />

//                 </div>

//               </div>
//             )}

//             {/* ==================================================
//                 EMAIL
//             ================================================== */}

//             <div className="space-y-1.5">

//               <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
//                 Email Address
//               </label>

//               <div className="relative">

//                 <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />

//                 <input
//                   type="email"
//                   value={email}
//                   onChange={(e) =>
//                     setEmail(e.target.value)
//                   }
//                   placeholder="you@example.com"
//                   required
//                   autoComplete="email"
//                   className="w-full h-11 pl-10 pr-4 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all"
//                 />

//               </div>

//             </div>

//             {/* ==================================================
//                 PASSWORD
//             ================================================== */}

//             <div className="space-y-1.5">

//               <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
//                 Password
//               </label>

//               <div className="relative">

//                 <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />

//                 <input
//                   type={
//                     showPw
//                       ? "text"
//                       : "password"
//                   }
//                   value={password}
//                   onChange={(e) =>
//                     setPassword(e.target.value)
//                   }
//                   placeholder={
//                     mode === "signup"
//                       ? "Min 6 characters"
//                       : "Your password"
//                   }
//                   required
//                   minLength={6}
//                   autoComplete={
//                     mode === "signup"
//                       ? "new-password"
//                       : "current-password"
//                   }
//                   className="w-full h-11 pl-10 pr-11 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all"
//                 />

//                 <button
//                   type="button"
//                   onClick={() =>
//                     setShowPw((p) => !p)
//                   }
//                   className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
//                 >
//                   {showPw ? (
//                     <EyeOff className="w-4 h-4" />
//                   ) : (
//                     <Eye className="w-4 h-4" />
//                   )}
//                 </button>

//               </div>

//             </div>

//             {/* ==================================================
//                 SUBMIT
//             ================================================== */}

//             <button
//               type="submit"
//               disabled={loading}
//               className="w-full h-11 flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed transition-all glow-cyan mt-2"
//             >

//               {loading ? (
//                 <>
//                   <Loader2 className="w-4 h-4 animate-spin" />
//                   Processing…
//                 </>
//               ) : mode === "signin" ? (
//                 "Sign In"
//               ) : (
//                 "Create Account"
//               )}

//             </button>

//           </form>

//           {/* ==================================================
//               SWITCH
//           ================================================== */}

//           <div className="mt-6 text-center text-sm text-muted-foreground">

//             {mode === "signin"
//               ? "Don't have an account? "
//               : "Already have an account? "}

//             <button
//               type="button"
//               onClick={switchMode}
//               className="text-primary hover:underline font-medium"
//             >
//               {mode === "signin"
//                 ? "Sign Up"
//                 : "Sign In"}
//             </button>

//           </div>

//         </div>

//         {/* ====================================================
//             BACK
//         ==================================================== */}

//         <p className="text-center text-xs text-muted-foreground mt-6">

//           <Link
//             to="/"
//             className="hover:text-primary transition-colors"
//           >
//             ← Back to Home
//           </Link>

//         </p>

//       </div>

//     </div>
//   );
// }











import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { BACKEND_URL, checkBackendHealth, fetchWithWakeupRetry } from "@/lib/apiConfig";
import {
  Scan,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
} from "lucide-react";

type Mode = "signin" | "signup";

type UserData = {
  id: number;
  name?: string;
  email: string;
  created_at?: string | null;
};

type AuthResponse = {
  success?: boolean;
  message?: string;
  error?: string;
  token?: string;
  user?: UserData;
};

export default function Auth() {
  const navigate = useNavigate();
  const { login: authLogin } = useAuth();

  // ============================================================
  // MODE
  // ============================================================

  const [mode, setMode] = useState<Mode>("signin");

  // ============================================================
  // FORM STATE
  // ============================================================

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPw, setShowPw] = useState(false);

  // ============================================================
  // UI STATE
  // ============================================================

  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // ============================================================
  // RESET MESSAGES
  // ============================================================

  const resetMessages = () => {
    setError(null);
    setInfo(null);
  };

  // ============================================================
  // SIGN UP
  // ============================================================

  const signup = async () => {
    // ----------------------------------------------------------
    // VALIDATION
    // ----------------------------------------------------------

    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    // ----------------------------------------------------------
    // REQUEST
    // ----------------------------------------------------------

    let response: Response;
    try {
      response = await fetchWithWakeupRetry(
        `${BACKEND_URL}/signup`,
        {
          method: "POST",

          credentials: "include",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password,
          }),
        }
      );
    } catch {
      const healthState = await checkBackendHealth();
      throw new Error(
        healthState.ok
          ? "The backend is reachable but the signup request failed. Please try again."
          : healthState.message
      );
    }

    // ----------------------------------------------------------
    // READ RESPONSE
    // ----------------------------------------------------------

    const responseText = await response.text();

    let data: AuthResponse;

    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error(
        `Backend returned an invalid response (${response.status}).`
      );
    }

    // ----------------------------------------------------------
    // HANDLE ERROR
    // ----------------------------------------------------------

    if (!response.ok || !data.success) {
      throw new Error(
        data.error ||
          data.message ||
          "Unable to create account."
      );
    }

    // ----------------------------------------------------------
    // SUCCESS
    // ----------------------------------------------------------

    setInfo(
      "Account created successfully. Please sign in."
    );

    // Clear signup-specific fields.
    setName("");
    setPassword("");

    // Keep email so the user can immediately sign in.
    setMode("signin");
  };

  // ============================================================
  // SIGN IN
  // ============================================================

  const signin = async () => {
    // ----------------------------------------------------------
    // VALIDATION
    // ----------------------------------------------------------

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    // ----------------------------------------------------------
    // REQUEST
    // ----------------------------------------------------------

    let response: Response;
    try {
      response = await fetchWithWakeupRetry(
        `${BACKEND_URL}/login`,
        {
          method: "POST",

          credentials: "include",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password,
          }),
        }
      );
    } catch {
      const healthState = await checkBackendHealth();
      throw new Error(
        healthState.ok
          ? "The backend is reachable but the sign-in request failed. Please try again."
          : healthState.message
      );
    }

    // ----------------------------------------------------------
    // READ RESPONSE
    // ----------------------------------------------------------

    const responseText = await response.text();

    let data: AuthResponse;

    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error(
        `Backend returned an invalid response (${response.status}).`
      );
    }

    // ----------------------------------------------------------
    // HANDLE ERROR
    // ----------------------------------------------------------

    if (!response.ok || !data.success) {
      throw new Error(
        data.error ||
          data.message ||
          "Invalid email or password."
      );
    }

    // ----------------------------------------------------------
    // SAVE USER
    // ----------------------------------------------------------

    if (data.user) {
      authLogin(data.user, data.token);
    }

    // ----------------------------------------------------------
    // GO TO DASHBOARD
    // ----------------------------------------------------------

    navigate("/dashboard");
  };

  // ============================================================
  // FORM SUBMIT
  // ============================================================

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    resetMessages();
    setLoading(true);

    try {
      if (mode === "signup") {
        await signup();
      } else {
        await signin();
      }
    } catch (err) {
      console.error(
        "Authentication error:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // SWITCH SIGN IN / SIGN UP
  // ============================================================

  const switchMode = (
    newMode?: Mode
  ) => {
    resetMessages();

    if (newMode) {
      setMode(newMode);
    } else {
      setMode((currentMode) =>
        currentMode === "signin"
          ? "signup"
          : "signin"
      );
    }

    setPassword("");
  };

  // ============================================================
  // UI
  // ============================================================

  return (
    <div className="min-h-screen flex items-center justify-center bg-hero grid-overlay px-4 pt-16">

      {/* ======================================================
          CORNER BRACKETS
      ====================================================== */}

      <div className="absolute top-24 left-8 w-8 h-8 border-t-2 border-l-2 border-primary/30 hidden md:block" />

      <div className="absolute top-24 right-8 w-8 h-8 border-t-2 border-r-2 border-primary/30 hidden md:block" />

      <div className="absolute bottom-8 left-8 w-8 h-8 border-b-2 border-l-2 border-primary/30 hidden md:block" />

      <div className="absolute bottom-8 right-8 w-8 h-8 border-b-2 border-r-2 border-primary/30 hidden md:block" />

      <div className="w-full max-w-md">

        {/* ====================================================
            LOGO
        ==================================================== */}

        <div className="text-center mb-8">

          <Link
            to="/"
            className="inline-flex items-center gap-2 mb-4 group"
          >
            <Scan className="w-7 h-7 text-primary animate-pulse-cyan" />

            <span className="font-mono font-bold text-xl tracking-widest text-foreground">
              INFRA
              <span className="text-primary">
                SCAN
              </span>
            </span>
          </Link>

          <p className="text-muted-foreground text-sm">
            {mode === "signin"
              ? "Sign in to access your dashboard"
              : "Create an account to get started"}
          </p>

        </div>

        {/* ====================================================
            CARD
        ==================================================== */}

        <div className="rounded-2xl border border-border bg-surface-1/80 backdrop-blur p-8 shadow-xl">

          {/* ==================================================
              TAB SWITCHER
          ================================================== */}

          <div className="flex rounded-lg border border-border bg-background p-1 mb-6">

            {(["signin", "signup"] as Mode[]).map(
              (m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchMode(m)}
                  className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
                    mode === m
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {m === "signin"
                    ? "Sign In"
                    : "Sign Up"}
                </button>
              )
            )}

          </div>

          {/* ==================================================
              ERROR
          ================================================== */}

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-severity-severe/10 border border-severity-severe/30 text-severity-severe text-sm mb-4">

              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />

              <span>
                {error}
              </span>

            </div>
          )}

          {/* ==================================================
              SUCCESS / INFO
          ================================================== */}

          {info && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-primary/10 border border-primary/30 text-primary text-sm mb-4">

              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />

              <span>
                {info}
              </span>

            </div>
          )}

          {/* ==================================================
              FORM
          ================================================== */}

          <form
            onSubmit={handleSubmit}
            className="space-y-4"
          >

            {/* =================================================
                NAME
            ================================================= */}

            {mode === "signup" && (
              <div className="space-y-1.5">

                <label
                  htmlFor="name"
                  className="text-xs font-medium text-muted-foreground uppercase tracking-wider"
                >
                  Name
                </label>

                <div className="relative">

                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />

                  <input
                    id="name"
                    name="name"
                    type="text"
                    value={name}
                    onChange={(e) =>
                      setName(e.target.value)
                    }
                    placeholder="Your name"
                    required
                    autoComplete="name"
                    disabled={loading}
                    className="w-full h-11 pl-10 pr-4 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all disabled:opacity-60"
                  />

                </div>

              </div>
            )}

            {/* =================================================
                EMAIL
            ================================================= */}

            <div className="space-y-1.5">

              <label
                htmlFor="email"
                className="text-xs font-medium text-muted-foreground uppercase tracking-wider"
              >
                Email Address
              </label>

              <div className="relative">

                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />

                <input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                  disabled={loading}
                  className="w-full h-11 pl-10 pr-4 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all disabled:opacity-60"
                />

              </div>

            </div>

            {/* =================================================
                PASSWORD
            ================================================= */}

            <div className="space-y-1.5">

              <label
                htmlFor="password"
                className="text-xs font-medium text-muted-foreground uppercase tracking-wider"
              >
                Password
              </label>

              <div className="relative">

                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />

                <input
                  id="password"
                  name="password"
                  type={
                    showPw
                      ? "text"
                      : "password"
                  }
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  placeholder={
                    mode === "signup"
                      ? "Min 6 characters"
                      : "Your password"
                  }
                  required
                  minLength={6}
                  autoComplete={
                    mode === "signup"
                      ? "new-password"
                      : "current-password"
                  }
                  disabled={loading}
                  className="w-full h-11 pl-10 pr-11 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all disabled:opacity-60"
                />

                <button
                  type="button"
                  aria-label={
                    showPw
                      ? "Hide password"
                      : "Show password"
                  }
                  onClick={() =>
                    setShowPw((previous) => !previous)
                  }
                  disabled={loading}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
                >
                  {showPw ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>

              </div>

            </div>

            {/* =================================================
                SUBMIT
            ================================================= */}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed transition-all glow-cyan mt-2"
            >

              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing…
                </>
              ) : mode === "signin" ? (
                "Sign In"
              ) : (
                "Create Account"
              )}

            </button>

          </form>

          {/* ==================================================
              SWITCH
          ================================================== */}

          <div className="mt-6 text-center text-sm text-muted-foreground">

            {mode === "signin"
              ? "Don't have an account? "
              : "Already have an account? "}

            <button
              type="button"
              onClick={() => switchMode()}
              className="text-primary hover:underline font-medium"
            >
              {mode === "signin"
                ? "Sign Up"
                : "Sign In"}
            </button>

          </div>

        </div>

        {/* ====================================================
            BACK
        ==================================================== */}

        <p className="text-center text-xs text-muted-foreground mt-6">

          <Link
            to="/"
            className="hover:text-primary transition-colors"
          >
            ← Back to Home
          </Link>

        </p>

      </div>

    </div>
  );
}