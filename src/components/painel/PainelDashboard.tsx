// Escuta atualizações da base Excel -> Supabase em tempo real via painel_sync_meta
  useEffect(() => {
    const syncChannel = supabase
      .channel("painel-data-realtime-sync")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "painel_sync_meta",
        },
        async () => {
          try {
            const freshData = await loadPainelData();
            const w = window as LegacyWindow;
            w.__PAINEL_DATA__ = freshData;
            w.init?.();
          } catch (err) {
            console.error("[Painel Realtime] Falha ao atualizar dados:", err);
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(syncChannel);
    };
  }, []);