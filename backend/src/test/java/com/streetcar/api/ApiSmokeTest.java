package com.streetcar.api;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
@SpringBootTest @AutoConfigureMockMvc
class ApiSmokeTest {
    @Autowired MockMvc mvc;
    @Test void healthEndpointIsAvailable() throws Exception { mvc.perform(get("/api/health")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ok")); }
    @Test void vehicleCatalogIsPublicAndReturnsAnArray() throws Exception { mvc.perform(get("/api/veiculos")).andExpect(status().isOk()).andExpect(jsonPath("$[0].nome").exists()); }
}
