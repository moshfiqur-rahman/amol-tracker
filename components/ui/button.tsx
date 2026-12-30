const styles={primary:"bg-tile text-white",outline:"border border-night/20 bg-white",danger:"text-rose",dangerSolid:"bg-rose text-white"};
export function Button({variant="outline",className="",...p}:React.ComponentProps<"button">&{variant?:keyof typeof styles}){
 return <button type="button" className={`rounded-md px-3 py-1.5 font-semibold focus-visible:outline-2 focus-visible:outline-lamp ${styles[variant]} ${className}`} {...p}/>
}
